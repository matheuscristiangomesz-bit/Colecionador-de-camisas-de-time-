import {
  type AcervoFoto,
  type AcervoItem,
  type BackupV2,
  type CamisaItem,
  type CardItem,
  type CollectorProfile,
  type EstadioItem,
  isItemLinkedToEstadio,
  type ItemCategory,
  ITEM_CATEGORIES,
  type JogoItem,
  LIMITS,
} from '../types/acervo';
import {
  clampNonNegativeInt,
  clampString,
  compressDataUrlIfNeeded,
  compressImageFile,
  isValidId,
  uid,
} from './format';

const DB_NAME = 'meu_acervo_v2';
const DB_VERSION = 1;
const STORE_ITEMS = 'items';
const STORE_FOTOS = 'fotos';
const STORE_META = 'meta';

// Legacy v1 keys (read-only during migration — never deleted automatically)
const LEGACY_PROFILE_KEY = 'camisa_collection_profile_v1';
const LEGACY_ITEMS_KEY = 'camisa_collection_camisas_v1';
const LEGACY_IDB_NAME = 'camisa_collection_db';
const LEGACY_IDB_FOTOS = 'fotos';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_ITEMS)) {
        db.createObjectStore(STORE_ITEMS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_FOTOS)) {
        db.createObjectStore(STORE_FOTOS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Não foi possível abrir o IndexedDB.'));
  });
}

function idbGet<T>(storeName: string, key: string): Promise<T | undefined> {
  return openDb().then(
    (db) =>
      new Promise<T | undefined>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).get(key);
        req.onsuccess = () => {
          db.close();
          resolve(req.result as T | undefined);
        };
        req.onerror = () => {
          db.close();
          reject(req.error);
        };
      }),
  );
}

function idbGetAll<T>(storeName: string): Promise<T[]> {
  return openDb().then(
    (db) =>
      new Promise<T[]>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => {
          db.close();
          resolve((req.result as T[]) ?? []);
        };
        req.onerror = () => {
          db.close();
          reject(req.error);
        };
      }),
  );
}

function idbPut(storeName: string, value: unknown): Promise<void> {
  return openDb().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(value);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error('Erro ao gravar no IndexedDB.'));
        };
      }),
  );
}

function idbDelete(storeName: string, key: string): Promise<void> {
  return openDb().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(key);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error);
        };
      }),
  );
}

// ---------------------------------------------------------------------------
// Legacy v1 Reader & Converter (Preserves existing Camisas & Cards!)
// ---------------------------------------------------------------------------
interface LegacyV1Item {
  id?: string;
  col?: string;
  nome?: string;
  temporada?: string;
  uniforme?: string;
  marca?: string;
  jogador?: string;
  numero?: string;
  tamanho?: string;
  estado?: string;
  historia?: string;
  obs?: string;
  fav?: boolean;
  thumb?: string;
  fotoIds?: string[];
  fotos?: string[];
  criado?: number;
}

function readLegacyIndexedDbFotos(): Promise<Array<{ id: string; d: string; order?: number }>> {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(LEGACY_IDB_NAME);
      req.onupgradeneeded = () => {
        // Legacy DB didn't exist — abort creation
        req.transaction?.abort();
      };
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(LEGACY_IDB_FOTOS)) {
          db.close();
          resolve([]);
          return;
        }
        const tx = db.transaction(LEGACY_IDB_FOTOS, 'readonly');
        const getReq = tx.objectStore(LEGACY_IDB_FOTOS).getAll();
        getReq.onsuccess = () => {
          db.close();
          resolve((getReq.result as Array<{ id: string; d: string; order?: number }>) ?? []);
        };
        getReq.onerror = () => {
          db.close();
          resolve([]);
        };
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

function convertLegacyItem(raw: LegacyV1Item): AcervoItem | null {
  const kind = raw.col || 'Camisa';
  // Drop removed categories (Miniatura, quadrinhos)
  if (kind !== 'Camisa' && kind !== 'Card') return null;

  const id = raw.id && isValidId(raw.id) ? raw.id : uid();
  const nome = clampString(raw.nome, LIMITS.SHORT_MAX);
  if (!nome) return null;

  const rawFotoIds = Array.isArray(raw.fotoIds)
    ? raw.fotoIds
    : Array.isArray(raw.fotos)
      ? raw.fotos
      : [];
  const fotoIds = rawFotoIds
    .filter((fid): fid is string => typeof fid === 'string' && isValidId(fid))
    .slice(0, LIMITS.MAX_PHOTOS_PER_ITEM);

  const observacoes = [raw.historia, raw.obs]
    .map((s) => String(s ?? '').trim())
    .filter(Boolean)
    .join('\n\n')
    .slice(0, LIMITS.LONG_MAX);

  const base = {
    id,
    fav: Boolean(raw.fav),
    thumb: typeof raw.thumb === 'string' ? raw.thumb.slice(0, LIMITS.THUMB_MAX_CHARS) : '',
    fotoIds,
    criado: typeof raw.criado === 'number' && raw.criado > 0 ? raw.criado : Date.now(),
    atualizado: Date.now(),
  };

  if (kind === 'Card') {
    const card: CardItem = {
      ...base,
      categoria: 'card',
      nome,
      time: clampString(raw.jogador, LIMITS.SHORT_MAX),
      colecao: clampString(raw.uniforme, LIMITS.SHORT_MAX),
      ano: clampString(raw.temporada, LIMITS.SHORT_MAX),
      numero: clampString(raw.numero, LIMITS.SHORT_MAX),
      marca: clampString(raw.marca, LIMITS.SHORT_MAX),
      estado: clampString(raw.estado, LIMITS.SHORT_MAX),
      observacoes,
    };
    return card;
  }

  const camisa: CamisaItem = {
    ...base,
    categoria: 'camisa',
    nome,
    temporada: clampString(raw.temporada, LIMITS.SHORT_MAX),
    modelo: clampString(raw.uniforme, LIMITS.SHORT_MAX),
    marca: clampString(raw.marca, LIMITS.SHORT_MAX),
    jogador: clampString(raw.jogador, LIMITS.SHORT_MAX),
    numero: clampString(raw.numero, LIMITS.SHORT_MAX),
    tamanho: clampString(raw.tamanho, LIMITS.SHORT_MAX),
    estado: clampString(raw.estado, LIMITS.SHORT_MAX),
    observacoes,
  };
  return camisa;
}

/**
 * Ensures IndexedDB is ready and migrates any legacy Camisa/Card items once
 * (never adding any mock/sample data).
 */
export async function initAndMigrateStore(): Promise<{
  items: AcervoItem[];
  profile: CollectorProfile;
}> {
  const migrationFlag = await idbGet<{ key: string; value: boolean }>(
    STORE_META,
    'migrated_from_v1',
  );

  if (!migrationFlag?.value) {
    try {
      const legacyItemsRaw = localStorage.getItem(LEGACY_ITEMS_KEY);
      if (legacyItemsRaw) {
        const parsed = JSON.parse(legacyItemsRaw) as unknown;
        if (Array.isArray(parsed)) {
          const validFotoIds = new Set<string>();
          const legacyFotos = await readLegacyIndexedDbFotos();
          for (let i = 0; i < legacyFotos.length; i += 1) {
            const lf = legacyFotos[i];
            if (!lf || !lf.id || !lf.d) continue;
            const d = await compressDataUrlIfNeeded(lf.d, 1000, LIMITS.PHOTO_MAX_CHARS);
            if (!d) continue;
            await idbPut(STORE_FOTOS, {
              id: lf.id,
              itemId: 'migrated',
              d,
              order: lf.order ?? i,
            } satisfies AcervoFoto);
            validFotoIds.add(lf.id);
          }

          for (const raw of parsed) {
            if (!raw || typeof raw !== 'object') continue;
            const converted = convertLegacyItem(raw as LegacyV1Item);
            if (!converted) continue;
            converted.fotoIds = converted.fotoIds.filter((fid) => validFotoIds.has(fid));
            await idbPut(STORE_ITEMS, converted);
          }
        }
      }

      const legacyProfileRaw = localStorage.getItem(LEGACY_PROFILE_KEY);
      if (legacyProfileRaw) {
        const lp = JSON.parse(legacyProfileRaw) as Partial<CollectorProfile>;
        await idbPut(STORE_META, {
          key: 'profile',
          value: {
            nome: clampString(lp.nome, LIMITS.SHORT_MAX),
            bio: clampString(lp.bio, 300),
          } satisfies CollectorProfile,
        });
      }
    } catch (err) {
      console.warn('Falha não crítica na migração dos dados antigos:', err);
    }

    await idbPut(STORE_META, { key: 'migrated_from_v1', value: true });
  }

  const [items, profileRow] = await Promise.all([
    idbGetAll<AcervoItem>(STORE_ITEMS),
    idbGet<{ key: string; value: CollectorProfile }>(STORE_META, 'profile'),
  ]);

  const sortedItems = items
    .filter((i) => i && ITEM_CATEGORIES.includes(i.categoria))
    .sort((a, b) => (b.criado || 0) - (a.criado || 0));

  return {
    items: sortedItems,
    profile: profileRow?.value ?? { nome: '', bio: '' },
  };
}

// ---------------------------------------------------------------------------
// Profile CRUD
// ---------------------------------------------------------------------------
export async function saveProfile(profile: CollectorProfile): Promise<CollectorProfile> {
  const clean: CollectorProfile = {
    nome: clampString(profile.nome, LIMITS.SHORT_MAX),
    bio: clampString(profile.bio, 300),
  };
  await idbPut(STORE_META, { key: 'profile', value: clean });
  return clean;
}

// ---------------------------------------------------------------------------
// Photos CRUD
// ---------------------------------------------------------------------------
export function getFotoById(fotoId: string): Promise<AcervoFoto | undefined> {
  if (!isValidId(fotoId)) return Promise.resolve(undefined);
  return idbGet<AcervoFoto>(STORE_FOTOS, fotoId);
}

export function listAllFotos(): Promise<AcervoFoto[]> {
  return idbGetAll<AcervoFoto>(STORE_FOTOS);
}

export interface PendingPhotoUpload {
  file: File;
  label?: string;
}

// ---------------------------------------------------------------------------
// Item CRUD (with automatic Stadium linking & creation for Jogos!)
// ---------------------------------------------------------------------------
export async function saveAcervoItem(params: {
  draft: AcervoItem;
  existing?: AcervoItem | null;
  newPhotos: PendingPhotoUpload[];
  removedFotoIds: string[];
  newTicketFile?: File | null;
  removeTicketFoto?: boolean;
  allItems: AcervoItem[];
}): Promise<{ saved: AcervoItem; items: AcervoItem[]; createdEstadio?: EstadioItem }> {
  const {
    draft,
    existing,
    newPhotos,
    removedFotoIds,
    newTicketFile,
    removeTicketFoto,
    allItems,
  } = params;

  const itemId = existing ? existing.id : uid();
  let nextFotoIds = (existing?.fotoIds ?? []).filter((id) => !removedFotoIds.includes(id));

  // Upload new gallery photos
  const uploadedIds: string[] = [];
  let thumb = existing?.thumb ?? '';
  // If old thumb belonged to a deleted photo, we'll refresh it below
  const remainingSlots = Math.max(0, LIMITS.MAX_PHOTOS_PER_ITEM - nextFotoIds.length);
  const photosToStore = newPhotos.slice(0, remainingSlots);

  for (let i = 0; i < photosToStore.length; i += 1) {
    const p = photosToStore[i];
    const dataUrl = await compressImageFile(p.file, 1100, LIMITS.PHOTO_MAX_CHARS);
    const fotoId = uid();
    await idbPut(STORE_FOTOS, {
      id: fotoId,
      itemId,
      d: dataUrl,
      label: p.label,
      order: nextFotoIds.length + i,
    } satisfies AcervoFoto);
    uploadedIds.push(fotoId);
    if (i === 0 && (!thumb || removedFotoIds.length > 0)) {
      thumb = await compressImageFile(p.file, 420, LIMITS.THUMB_MAX_CHARS);
    }
  }

  nextFotoIds = [...nextFotoIds, ...uploadedIds].slice(0, LIMITS.MAX_PHOTOS_PER_ITEM);

  // Clean up removed photos
  const toDeleteIds = new Set(removedFotoIds);
  let nextTicketFotoId =
    draft.categoria === 'jogo' ? (removeTicketFoto ? '' : draft.ingressoFotoId) : '';
  if (draft.categoria === 'jogo' && removeTicketFoto && existing?.categoria === 'jogo' && existing.ingressoFotoId) {
    toDeleteIds.add(existing.ingressoFotoId);
  }

  // Handle dedicated ticket photo for Jogos
  if (draft.categoria === 'jogo' && newTicketFile) {
    if (existing?.categoria === 'jogo' && existing.ingressoFotoId) {
      toDeleteIds.add(existing.ingressoFotoId);
    }
    const ticketDataUrl = await compressImageFile(newTicketFile, 1100, LIMITS.PHOTO_MAX_CHARS);
    const ticketId = uid();
    await idbPut(STORE_FOTOS, {
      id: ticketId,
      itemId,
      d: ticketDataUrl,
      label: 'ingresso',
      order: -1,
    } satisfies AcervoFoto);
    nextTicketFotoId = ticketId;
    if (!thumb && nextFotoIds.length === 0) {
      thumb = await compressImageFile(newTicketFile, 420, LIMITS.THUMB_MAX_CHARS);
    }
  }

  for (const delId of toDeleteIds) {
    await idbDelete(STORE_FOTOS, delId).catch(() => undefined);
  }

  // Refresh thumbnail if it was emptied or first photo was removed
  if (nextFotoIds.length > 0 && (!thumb || (existing?.fotoIds[0] && toDeleteIds.has(existing.fotoIds[0])))) {
    const firstFoto = await getFotoById(nextFotoIds[0]);
    if (firstFoto?.d) {
      thumb = await compressDataUrlIfNeeded(firstFoto.d, 420, LIMITS.THUMB_MAX_CHARS);
    }
  } else if (nextFotoIds.length === 0 && !nextTicketFotoId) {
    thumb = '';
  }

  // Auto-link or auto-create Stadium when saving a Jogo!
  let createdEstadio: EstadioItem | undefined;
  let finalDraft: AcervoItem = {
    ...draft,
    id: itemId,
    fotoIds: nextFotoIds,
    thumb,
    fav: existing ? existing.fav : draft.fav,
    criado: existing?.criado ?? Date.now(),
    atualizado: Date.now(),
  };

  if (finalDraft.categoria === 'jogo') {
    const stadiumName = clampString(finalDraft.estadioNome, LIMITS.SHORT_MAX);
    let stadiumId = finalDraft.estadioId;

    if (stadiumName) {
      const existingMatch = allItems.find(
        (i): i is EstadioItem =>
          i.categoria === 'estadio' &&
          (i.id === stadiumId || i.nome.trim().toLowerCase() === stadiumName.toLowerCase()),
      );

      if (existingMatch) {
        stadiumId = existingMatch.id;
      } else {
        const newEstadio: EstadioItem = {
          id: uid(),
          categoria: 'estadio',
          nome: stadiumName,
          cidade: '',
          pais: '',
          observacoes: '',
          fav: false,
          thumb: '',
          fotoIds: [],
          criado: Date.now() - 1,
          atualizado: Date.now(),
        };
        await idbPut(STORE_ITEMS, newEstadio);
        createdEstadio = newEstadio;
        stadiumId = newEstadio.id;
      }
    } else {
      stadiumId = '';
    }

    finalDraft = {
      ...finalDraft,
      estadioId: stadiumId,
      estadioNome: stadiumName,
      ingressoFotoId: nextTicketFotoId,
    };
  }

  await idbPut(STORE_ITEMS, finalDraft);

  // If editing a stadium's name, keep denormalized stadiumName synced on linked jogos
  let updatedList = allItems.filter((i) => i.id !== finalDraft.id);
  if (createdEstadio) {
    updatedList.push(createdEstadio);
  }
  updatedList.push(finalDraft);

  if (finalDraft.categoria === 'estadio') {
    const nextName = finalDraft.nome;
    const synced: AcervoItem[] = [];
    for (const item of updatedList) {
      if (item.categoria === 'jogo' && item.estadioId === finalDraft.id && item.estadioNome !== nextName) {
        const updatedJogo: JogoItem = { ...item, estadioNome: nextName };
        await idbPut(STORE_ITEMS, updatedJogo);
        synced.push(updatedJogo);
      } else {
        synced.push(item);
      }
    }
    updatedList = synced;
  }

  updatedList.sort((a, b) => (b.criado || 0) - (a.criado || 0));
  return { saved: finalDraft, items: updatedList, createdEstadio };
}

export async function toggleFavorite(item: AcervoItem): Promise<AcervoItem> {
  const updated: AcervoItem = {
    ...item,
    fav: !item.fav,
    atualizado: Date.now(),
  };
  await idbPut(STORE_ITEMS, updated);
  return updated;
}

export async function deleteAcervoItem(
  item: AcervoItem,
  allItems: AcervoItem[],
): Promise<AcervoItem[]> {
  await idbDelete(STORE_ITEMS, item.id);

  // Delete attached photos
  const fotoIds = [...(item.fotoIds ?? [])];
  if (item.categoria === 'jogo' && item.ingressoFotoId) {
    fotoIds.push(item.ingressoFotoId);
  }
  for (const fid of fotoIds) {
    await idbDelete(STORE_FOTOS, fid).catch(() => undefined);
  }

  // If deleting a stadium, unlink jogos safely without deleting them
  let remaining = allItems.filter((i) => i.id !== item.id);
  if (item.categoria === 'estadio') {
    const next: AcervoItem[] = [];
    for (const other of remaining) {
      if (other.categoria === 'jogo' && isItemLinkedToEstadio(other, item)) {
        const unlinked: JogoItem = { ...other, estadioId: '' };
        await idbPut(STORE_ITEMS, unlinked);
        next.push(unlinked);
      } else {
        next.push(other);
      }
    }
    remaining = next;
  }

  return remaining;
}

// ---------------------------------------------------------------------------
// Backup Export & Restore (supports v2 and legacy v1 backups!)
// ---------------------------------------------------------------------------
export async function buildBackupV2(
  profile: CollectorProfile,
  items: AcervoItem[],
): Promise<BackupV2> {
  const fotos = await listAllFotos();
  return {
    versao: 2,
    exportadoEm: new Date().toISOString(),
    perfil: profile,
    itens: items,
    fotos,
  };
}

export async function restoreBackupJson(
  rawText: string,
  onProgress?: (msg: string) => void,
): Promise<{
  importedItens: number;
  importedFotos: number;
  items: AcervoItem[];
  profile: CollectorProfile;
}> {
  const parsed = JSON.parse(rawText) as Partial<BackupV2> & {
    camisas?: LegacyV1Item[];
  };
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('O arquivo selecionado não é um backup válido.');
  }

  const isV2 = parsed.versao === 2 && Array.isArray(parsed.itens);
  const isV1 = Array.isArray(parsed.camisas);
  if (!isV2 && !isV1) {
    throw new Error('Formato de backup não reconhecido.');
  }

  let importedFotos = 0;
  let importedItens = 0;
  const validFotoIds = new Set<string>();

  const fotosList = Array.isArray(parsed.fotos) ? parsed.fotos : [];
  for (let i = 0; i < fotosList.length; i += 1) {
    const f = fotosList[i];
    if (!f || !f.d || typeof f.d !== 'string') continue;
    const fid = f.id && isValidId(f.id) ? f.id : uid();
    const d = await compressDataUrlIfNeeded(f.d, 1100, LIMITS.PHOTO_MAX_CHARS);
    if (!d) continue;
    await idbPut(STORE_FOTOS, {
      id: fid,
      itemId: f.itemId && isValidId(f.itemId) ? f.itemId : 'restored',
      d,
      label: f.label,
      order: typeof f.order === 'number' ? f.order : i,
    } satisfies AcervoFoto);
    validFotoIds.add(fid);
    importedFotos += 1;
    if (onProgress) onProgress(`Restaurando fotos (${importedFotos}/${fotosList.length})…`);
  }

  if (isV2 && parsed.itens) {
    for (let i = 0; i < parsed.itens.length; i += 1) {
      const raw = parsed.itens[i];
      if (!raw || !ITEM_CATEGORIES.includes(raw.categoria)) continue;
      const itemId = raw.id && isValidId(raw.id) ? raw.id : uid();
      const cleanedFotoIds = (raw.fotoIds ?? []).filter((fid) => validFotoIds.has(fid));
      let thumb = typeof raw.thumb === 'string' ? raw.thumb : '';
      if (thumb) {
        thumb = await compressDataUrlIfNeeded(thumb, 420, LIMITS.THUMB_MAX_CHARS);
      }

      const itemToSave: AcervoItem =
        raw.categoria === 'album'
          ? {
              ...raw,
              id: itemId,
              totalFigurinhas: clampNonNegativeInt(raw.totalFigurinhas),
              tenhoFigurinhas: clampNonNegativeInt(raw.tenhoFigurinhas),
              fotoIds: cleanedFotoIds,
              thumb,
            }
          : raw.categoria === 'jogo'
            ? {
                ...raw,
                id: itemId,
                ingressoFotoId:
                  raw.ingressoFotoId && validFotoIds.has(raw.ingressoFotoId)
                    ? raw.ingressoFotoId
                    : '',
                fotoIds: cleanedFotoIds,
                thumb,
              }
            : {
                ...raw,
                id: itemId,
                fotoIds: cleanedFotoIds,
                thumb,
              };

      await idbPut(STORE_ITEMS, itemToSave);
      importedItens += 1;
      if (onProgress) onProgress(`Restaurando itens (${importedItens}/${parsed.itens.length})…`);
    }
  } else if (isV1 && parsed.camisas) {
    for (let i = 0; i < parsed.camisas.length; i += 1) {
      const converted = convertLegacyItem(parsed.camisas[i]);
      if (!converted) continue;
      converted.fotoIds = converted.fotoIds.filter((fid) => validFotoIds.has(fid));
      if (converted.thumb) {
        converted.thumb = await compressDataUrlIfNeeded(
          converted.thumb,
          420,
          LIMITS.THUMB_MAX_CHARS,
        );
      }
      await idbPut(STORE_ITEMS, converted);
      importedItens += 1;
      if (onProgress) onProgress(`Restaurando itens (${importedItens}/${parsed.camisas.length})…`);
    }
  }

  let profile: CollectorProfile = { nome: '', bio: '' };
  if (parsed.perfil && typeof parsed.perfil === 'object') {
    profile = await saveProfile({
      nome: parsed.perfil.nome ?? '',
      bio: parsed.perfil.bio ?? '',
    });
  } else {
    const existingProfile = await idbGet<{ key: string; value: CollectorProfile }>(
      STORE_META,
      'profile',
    );
    profile = existingProfile?.value ?? { nome: '', bio: '' };
  }

  const allItems = (await idbGetAll<AcervoItem>(STORE_ITEMS))
    .filter((i) => i && ITEM_CATEGORIES.includes(i.categoria))
    .sort((a, b) => (b.criado || 0) - (a.criado || 0));

  return { importedItens, importedFotos, items: allItems, profile };
}
