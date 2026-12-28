import {
  type BackupPayload,
  type Camisa,
  type CamisaFormData,
  type CamisaFoto,
  type CollectorProfile,
  getFieldsForKind,
  normalizeItemKind,
  SCHEMA_LIMITS,
  type ValueHistoryEntry,
} from '../types/collection';
import {
  clampMoney,
  clampString,
  compressDataUrlIfNeeded,
  compressImageFile,
  isValidId,
  uid,
} from './format';

export const LOCAL_USER_ID = 'local';

const PROFILE_STORAGE_KEY = 'camisa_collection_profile_v1';
const CAMISAS_STORAGE_KEY = 'camisa_collection_camisas_v1';
const IDB_NAME = 'camisa_collection_db';
const IDB_VERSION = 1;
const IDB_FOTOS_STORE = 'fotos';

const memoryFotos = new Map<string, CamisaFoto>();

function openFotosDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_FOTOS_STORE)) {
          db.createObjectStore(IDB_FOTOS_STORE, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function putFoto(foto: CamisaFoto): Promise<void> {
  memoryFotos.set(foto.id, foto);
  const db = await openFotosDb();
  if (!db) return;
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_FOTOS_STORE, 'readwrite');
    tx.objectStore(IDB_FOTOS_STORE).put(foto);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Erro ao salvar foto localmente.'));
    };
  });
}

async function removeFoto(fotoId: string): Promise<void> {
  memoryFotos.delete(fotoId);
  const db = await openFotosDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(IDB_FOTOS_STORE, 'readwrite');
    tx.objectStore(IDB_FOTOS_STORE).delete(fotoId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      resolve();
    };
  });
}

export async function getLocalFotoById(fotoId: string): Promise<CamisaFoto | null> {
  if (!isValidId(fotoId)) return null;
  const cached = memoryFotos.get(fotoId);
  if (cached) return cached;

  const db = await openFotosDb();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(IDB_FOTOS_STORE, 'readonly');
    const req = tx.objectStore(IDB_FOTOS_STORE).get(fotoId);
    req.onsuccess = () => {
      db.close();
      const result = req.result as CamisaFoto | undefined;
      if (result) memoryFotos.set(result.id, result);
      resolve(result ?? null);
    };
    req.onerror = () => {
      db.close();
      resolve(null);
    };
  });
}

export async function listAllLocalFotos(): Promise<CamisaFoto[]> {
  const db = await openFotosDb();
  if (!db) return Array.from(memoryFotos.values());
  return new Promise((resolve) => {
    const tx = db.transaction(IDB_FOTOS_STORE, 'readonly');
    const req = tx.objectStore(IDB_FOTOS_STORE).getAll();
    req.onsuccess = () => {
      db.close();
      const list = (req.result as CamisaFoto[] | undefined) ?? [];
      resolve(list);
    };
    req.onerror = () => {
      db.close();
      resolve(Array.from(memoryFotos.values()));
    };
  });
}

function sanitizeHist(raw: unknown): ValueHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is { d: unknown; v: unknown } => !!entry && typeof entry === 'object')
    .map((entry) => ({
      d: clampString(entry.d, 20) || new Date().toISOString().slice(0, 10),
      v: clampMoney(entry.v),
    }))
    .filter((entry) => entry.d.length >= 4)
    .slice(-SCHEMA_LIMITS.HIST_MAX);
}

function sanitizeFotoIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((id) => String(id ?? ''))
    .filter((id) => isValidId(id))
    .slice(0, SCHEMA_LIMITS.FOTO_IDS_MAX);
}

function writeCamisas(items: Camisa[]): void {
  try {
    localStorage.setItem(CAMISAS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    throw new Error(
      'Espaço local cheio para salvar os dados da coleção. Exporte um backup ou reduza o número de fotos.',
    );
  }
}

export function getLocalProfile(): CollectorProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<CollectorProfile>;
    return {
      ownerId: LOCAL_USER_ID,
      nome: clampString(data.nome, SCHEMA_LIMITS.PROFILE_NOME_MAX),
      bio: clampString(data.bio, SCHEMA_LIMITS.PROFILE_BIO_MAX),
    };
  } catch {
    return null;
  }
}

export function saveLocalProfile(nome: string, bio: string): CollectorProfile {
  const profile: CollectorProfile = {
    ownerId: LOCAL_USER_ID,
    nome: clampString(nome, SCHEMA_LIMITS.PROFILE_NOME_MAX),
    bio: clampString(bio, SCHEMA_LIMITS.PROFILE_BIO_MAX),
  };
  localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  return profile;
}

export function listLocalCamisas(): Camisa[] {
  try {
    const raw = localStorage.getItem(CAMISAS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Partial<Camisa> & { id: string } =>
        Boolean(item && typeof item === 'object' && 'id' in item),
      )
      .map((item) => ({
        id: String(item.id),
        ownerId: LOCAL_USER_ID,
        col: normalizeItemKind(item.col),
        nome: String(item.nome ?? ''),
        categoria: String(item.categoria ?? ''),
        pais: String(item.pais ?? ''),
        temporada: String(item.temporada ?? ''),
        uniforme: String(item.uniforme ?? ''),
        marca: String(item.marca ?? ''),
        jogador: String(item.jogador ?? ''),
        numero: String(item.numero ?? ''),
        tamanho: String(item.tamanho ?? ''),
        estado: String(item.estado ?? ''),
        tipo: String(item.tipo ?? ''),
        ano: String(item.ano ?? ''),
        data: String(item.data ?? ''),
        pago: Number(item.pago) || 0,
        valor: Number(item.valor) || 0,
        historia: String(item.historia ?? ''),
        obs: String(item.obs ?? ''),
        fav: Boolean(item.fav),
        rara: Boolean(item.rara),
        thumb: String(item.thumb ?? ''),
        fotoIds: sanitizeFotoIds(item.fotoIds),
        hist: sanitizeHist(item.hist),
        criado: Number(item.criado) || Date.now(),
      }));
  } catch {
    return [];
  }
}

export interface SaveLocalCamisaParams {
  existing?: Camisa | null;
  form: CamisaFormData;
  files: File[];
  replacePhotos: boolean;
}

export async function saveLocalCamisa({
  existing,
  form,
  files,
  replacePhotos,
}: SaveLocalCamisaParams): Promise<{ saved: Camisa; items: Camisa[] }> {
  const camisaId = existing ? existing.id : uid();
  if (!isValidId(camisaId)) {
    throw new Error('Identificador inválido para o item.');
  }

  const col = normalizeItemKind(form.col);
  const fields = getFieldsForKind(col);
  for (const f of fields) {
    if (f.required && !String(form[f.key] ?? '').trim()) {
      throw new Error('Preencha todos os campos obrigatórios marcados com *.');
    }
  }

  const shouldReplace = Boolean(existing && replacePhotos && files.length > 0);
  const baseFotoIds = shouldReplace ? [] : sanitizeFotoIds(existing?.fotoIds);
  const remainingSlots = Math.max(0, SCHEMA_LIMITS.FOTO_IDS_MAX - baseFotoIds.length);
  const filesToUpload = files.slice(0, remainingSlots);

  const uploadedIds: string[] = [];
  let newThumb = shouldReplace ? '' : clampString(existing?.thumb ?? '', SCHEMA_LIMITS.THUMB_MAX_CHARS);

  try {
    for (let i = 0; i < filesToUpload.length; i += 1) {
      const file = filesToUpload[i];
      const compressed = await compressImageFile(file, 1000, 180000);
      const fotoId = uid();
      await putFoto({
        id: fotoId,
        ownerId: LOCAL_USER_ID,
        camisaId,
        d: compressed,
        order: baseFotoIds.length + i,
      });
      uploadedIds.push(fotoId);
    }

    if (filesToUpload.length > 0 && (shouldReplace || !newThumb)) {
      newThumb = await compressImageFile(filesToUpload[0], 420, 48000);
    }

    if (newThumb && !SCHEMA_LIMITS.IMAGE_DATA_URL_PATTERN.test(newThumb)) {
      newThumb = '';
    }

    const activeKeys = new Set(fields.map((f) => f.key));
    const keepStr = (key: keyof CamisaFormData, maxLen: number) =>
      activeKeys.has(key) ? clampString(form[key], maxLen) : '';

    const pago = clampMoney(form.pago);
    const valor = clampMoney(form.valor);
    const today = new Date().toISOString().slice(0, 10);
    const hist = sanitizeHist(existing?.hist);
    if (!existing || Number(existing.valor) !== valor) {
      hist.push({ d: today, v: valor });
    }

    const saved: Camisa = {
      id: camisaId,
      ownerId: LOCAL_USER_ID,
      col,
      nome: keepStr('nome', SCHEMA_LIMITS.NOME_MAX),
      categoria: keepStr('categoria', 40),
      pais: keepStr('pais', SCHEMA_LIMITS.PAIS_MAX),
      temporada: keepStr('temporada', SCHEMA_LIMITS.TEMPORADA_MAX),
      uniforme: keepStr('uniforme', SCHEMA_LIMITS.UNIFORME_MAX),
      marca: keepStr('marca', SCHEMA_LIMITS.MARCA_MAX),
      jogador: keepStr('jogador', SCHEMA_LIMITS.JOGADOR_MAX),
      numero: keepStr('numero', SCHEMA_LIMITS.NUMERO_MAX),
      tamanho: keepStr('tamanho', SCHEMA_LIMITS.TAMANHO_MAX),
      estado: keepStr('estado', 60),
      tipo: keepStr('tipo', SCHEMA_LIMITS.TIPO_MAX),
      ano: keepStr('ano', SCHEMA_LIMITS.ANO_MAX),
      data: keepStr('data', SCHEMA_LIMITS.DATA_MAX),
      pago,
      valor,
      historia: keepStr('historia', SCHEMA_LIMITS.HISTORIA_MAX),
      obs: keepStr('obs', SCHEMA_LIMITS.OBS_MAX),
      fav: Boolean(existing?.fav),
      rara: Boolean(existing?.rara),
      thumb: newThumb,
      fotoIds: [...baseFotoIds, ...uploadedIds].slice(0, SCHEMA_LIMITS.FOTO_IDS_MAX),
      hist: hist.slice(-SCHEMA_LIMITS.HIST_MAX),
      criado: existing?.criado ?? Date.now(),
    };

    const current = listLocalCamisas();
    const next = [...current.filter((item) => item.id !== camisaId), saved];
    writeCamisas(next);

    if (shouldReplace && existing?.fotoIds?.length) {
      await Promise.all(
        existing.fotoIds.filter((oldId) => isValidId(oldId)).map((oldId) => removeFoto(oldId)),
      );
    }

    return { saved, items: next };
  } catch (err) {
    if (uploadedIds.length > 0) {
      await Promise.all(uploadedIds.map((id) => removeFoto(id)));
    }
    throw err;
  }
}

export function toggleLocalCamisaFlag(
  camisaId: string,
  flag: 'fav' | 'rara',
  nextValue: boolean,
): Camisa[] {
  const current = listLocalCamisas();
  const next = current.map((item) =>
    item.id === camisaId ? { ...item, [flag]: nextValue } : item,
  );
  writeCamisas(next);
  return next;
}

export async function deleteLocalCamisaWithFotos(camisa: Camisa): Promise<Camisa[]> {
  const current = listLocalCamisas();
  const next = current.filter((item) => item.id !== camisa.id);
  writeCamisas(next);
  if (camisa.fotoIds?.length) {
    await Promise.all(camisa.fotoIds.filter((id) => isValidId(id)).map((id) => removeFoto(id)));
  }
  return next;
}

export async function restoreLocalBackup(
  backup: BackupPayload,
  onProgress?: (msg: string) => void,
): Promise<{
  importedCamisas: number;
  importedFotos: number;
  camisas: Camisa[];
  profile?: CollectorProfile;
}> {
  let importedFotos = 0;
  let importedCamisas = 0;
  const validPhotoIds = new Set<string>();
  const photoCamisaMap = new Map<string, string>();

  for (const item of backup.camisas) {
    const rawId = item.id && isValidId(item.id) ? item.id : uid();
    const ids = Array.isArray(item.fotoIds)
      ? item.fotoIds
      : Array.isArray(item.fotos)
        ? item.fotos
        : [];
    for (const fid of ids) {
      if (typeof fid === 'string' && isValidId(fid)) {
        photoCamisaMap.set(fid, rawId);
      }
    }
  }

  if (Array.isArray(backup.fotos)) {
    const total = backup.fotos.length;
    for (let i = 0; i < total; i += 1) {
      const f = backup.fotos[i];
      if (!f || !f.d || typeof f.d !== 'string') continue;
      const fotoId = f.id && isValidId(f.id) ? f.id : uid();
      const targetCamisaId =
        f.camisaId && isValidId(f.camisaId)
          ? f.camisaId
          : photoCamisaMap.get(fotoId) ?? 'legacy_import';
      const compressed = await compressDataUrlIfNeeded(f.d, 1000, 180000);
      if (!compressed || !SCHEMA_LIMITS.IMAGE_DATA_URL_PATTERN.test(compressed)) continue;

      await putFoto({
        id: fotoId,
        ownerId: LOCAL_USER_ID,
        camisaId: targetCamisaId,
        d: compressed,
        order: typeof f.order === 'number' && f.order >= 0 && f.order <= 50 ? f.order : i,
      });
      validPhotoIds.add(fotoId);
      importedFotos += 1;
      if (onProgress) onProgress(`Restaurando fotos (${importedFotos}/${total})…`);
    }
  }

  const mapById = new Map<string, Camisa>(listLocalCamisas().map((c) => [c.id, c]));
  const totalCamisas = backup.camisas.length;

  for (let i = 0; i < totalCamisas; i += 1) {
    const raw = backup.camisas[i];
    if (!raw || typeof raw !== 'object') continue;
    const camisaId = raw.id && isValidId(raw.id) ? raw.id : uid();
    const nome = clampString(raw.nome, SCHEMA_LIMITS.NOME_MAX);
    if (!nome) continue;

    const rawFotoIds = Array.isArray(raw.fotoIds)
      ? raw.fotoIds
      : Array.isArray(raw.fotos)
        ? raw.fotos
        : [];
    const fotoIds = rawFotoIds
      .filter((fid): fid is string => typeof fid === 'string' && isValidId(fid) && validPhotoIds.has(fid))
      .slice(0, SCHEMA_LIMITS.FOTO_IDS_MAX);

    let thumb = '';
    if (typeof raw.thumb === 'string' && raw.thumb.length > 0) {
      thumb = await compressDataUrlIfNeeded(raw.thumb, 420, 48000);
    }

    const col = normalizeItemKind(raw.col);
    const camisa: Camisa = {
      id: camisaId,
      ownerId: LOCAL_USER_ID,
      col,
      nome,
      categoria: col === 'Camisa' ? clampString(raw.categoria, 40) : '',
      pais: clampString(raw.pais, SCHEMA_LIMITS.PAIS_MAX),
      temporada: clampString(raw.temporada, SCHEMA_LIMITS.TEMPORADA_MAX),
      uniforme: clampString(raw.uniforme, SCHEMA_LIMITS.UNIFORME_MAX),
      marca: clampString(raw.marca, SCHEMA_LIMITS.MARCA_MAX),
      jogador: clampString(raw.jogador, SCHEMA_LIMITS.JOGADOR_MAX),
      numero: clampString(raw.numero, SCHEMA_LIMITS.NUMERO_MAX),
      tamanho: clampString(raw.tamanho, SCHEMA_LIMITS.TAMANHO_MAX),
      estado: clampString(raw.estado, 60),
      tipo: clampString(raw.tipo, SCHEMA_LIMITS.TIPO_MAX),
      ano: clampString(raw.ano, SCHEMA_LIMITS.ANO_MAX),
      data: clampString(raw.data, SCHEMA_LIMITS.DATA_MAX),
      pago: clampMoney(raw.pago),
      valor: clampMoney(raw.valor),
      historia: clampString(raw.historia, SCHEMA_LIMITS.HISTORIA_MAX),
      obs: clampString(raw.obs, SCHEMA_LIMITS.OBS_MAX),
      fav: Boolean(raw.fav),
      rara: Boolean(raw.rara),
      thumb,
      fotoIds,
      hist: sanitizeHist(raw.hist),
      criado: typeof raw.criado === 'number' && raw.criado > 0 ? raw.criado : Date.now() + i,
    };

    mapById.set(camisaId, camisa);
    importedCamisas += 1;
    if (onProgress) onProgress(`Restaurando itens (${importedCamisas}/${totalCamisas})…`);
  }

  const camisas = Array.from(mapById.values());
  writeCamisas(camisas);

  let profile: CollectorProfile | undefined;
  if (backup.perfil && typeof backup.perfil === 'object') {
    profile = saveLocalProfile(
      clampString(backup.perfil.nome, SCHEMA_LIMITS.PROFILE_NOME_MAX),
      clampString(backup.perfil.bio, SCHEMA_LIMITS.PROFILE_BIO_MAX),
    );
  }

  return { importedCamisas, importedFotos, camisas, profile };
}
