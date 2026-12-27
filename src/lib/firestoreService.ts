import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  type BackupPayload,
  type Camisa,
  type CamisaFormData,
  type CamisaFoto,
  CATEGORIAS,
  type Categoria,
  type CollectorProfile,
  ESTADOS,
  type EstadoConservacao,
  SCHEMA_LIMITS,
  TAMANHOS,
  type Tamanho,
  TIPOS,
  type TipoCamisa,
  UNIFORMES,
  type Uniforme,
  type ValueHistoryEntry,
} from '../types/collection';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  clampMoney,
  clampString,
  compressDataUrlIfNeeded,
  compressImageFile,
  isValidId,
  uid,
} from './format';

function pickEnum<T extends readonly string[]>(val: unknown, allowed: T, fallback: T[number]): T[number] {
  const s = String(val ?? '');
  return (allowed as readonly string[]).includes(s) ? (s as T[number]) : fallback;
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

export function camisasCollectionPath(userId: string): string {
  return `users/${userId}/camisas`;
}

export function fotosCollectionPath(userId: string): string {
  return `users/${userId}/fotos`;
}

export function profileDocPath(userId: string): string {
  return `users/${userId}/profile/info`;
}

export async function getCollectorProfile(userId: string): Promise<CollectorProfile | null> {
  const path = profileDocPath(userId);
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'profile', 'info'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      ownerId: String(data.ownerId ?? userId),
      nome: clampString(data.nome, SCHEMA_LIMITS.PROFILE_NOME_MAX),
      bio: clampString(data.bio, SCHEMA_LIMITS.PROFILE_BIO_MAX),
      updatedAt: data.updatedAt,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveCollectorProfile(
  userId: string,
  nome: string,
  bio: string,
  existsAlready: boolean,
): Promise<CollectorProfile> {
  const path = profileDocPath(userId);
  const cleanNome = clampString(nome, SCHEMA_LIMITS.PROFILE_NOME_MAX);
  const cleanBio = clampString(bio, SCHEMA_LIMITS.PROFILE_BIO_MAX);
  const ref = doc(db, 'users', userId, 'profile', 'info');

  try {
    if (existsAlready) {
      await updateDoc(ref, {
        nome: cleanNome,
        bio: cleanBio,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: userId,
        nome: cleanNome,
        bio: cleanBio,
        updatedAt: serverTimestamp(),
      });
    }
    return { ownerId: userId, nome: cleanNome, bio: cleanBio };
  } catch (err) {
    handleFirestoreError(err, existsAlready ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function listCamisas(userId: string): Promise<Camisa[]> {
  const path = camisasCollectionPath(userId);
  try {
    const q = query(
      collection(db, 'users', userId, 'camisas'),
      where('ownerId', '==', userId),
      limit(500),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<Camisa, 'id'>),
      id: d.id,
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getFotoById(userId: string, fotoId: string): Promise<CamisaFoto | null> {
  if (!isValidId(fotoId)) return null;
  const path = `${fotosCollectionPath(userId)}/${fotoId}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'fotos', fotoId));
    if (!snap.exists()) return null;
    return {
      ...(snap.data() as Omit<CamisaFoto, 'id'>),
      id: snap.id,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function listAllFotos(userId: string): Promise<CamisaFoto[]> {
  const path = fotosCollectionPath(userId);
  try {
    const q = query(
      collection(db, 'users', userId, 'fotos'),
      where('ownerId', '==', userId),
      limit(500),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<CamisaFoto, 'id'>),
      id: d.id,
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export interface SaveCamisaParams {
  userId: string;
  existing?: Camisa | null;
  form: CamisaFormData;
  files: File[];
  replacePhotos: boolean;
}

export async function saveCamisa({
  userId,
  existing,
  form,
  files,
  replacePhotos,
}: SaveCamisaParams): Promise<Camisa> {
  const camisaId = existing ? existing.id : uid();
  if (!isValidId(camisaId)) {
    throw new Error('Identificador inválido para a camisa.');
  }

  const nome = clampString(form.nome, SCHEMA_LIMITS.NOME_MAX);
  const pais = clampString(form.pais, SCHEMA_LIMITS.PAIS_MAX);
  const temporada = clampString(form.temporada, SCHEMA_LIMITS.TEMPORADA_MAX);
  const marca = clampString(form.marca, SCHEMA_LIMITS.MARCA_MAX);
  if (!nome || !pais || !temporada || !marca) {
    throw new Error('Preencha todos os campos obrigatórios marcados com *.');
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
      await setDoc(doc(db, 'users', userId, 'fotos', fotoId), {
        ownerId: userId,
        camisaId,
        d: compressed,
        order: baseFotoIds.length + i,
        createdAt: serverTimestamp(),
      });
      uploadedIds.push(fotoId);
    }

    if (filesToUpload.length > 0 && (shouldReplace || !newThumb)) {
      newThumb = await compressImageFile(filesToUpload[0], 420, 48000);
    }

    if (newThumb && !SCHEMA_LIMITS.IMAGE_DATA_URL_PATTERN.test(newThumb)) {
      newThumb = '';
    }

    const pago = clampMoney(form.pago);
    const valor = clampMoney(form.valor);
    const today = new Date().toISOString().slice(0, 10);
    const hist = sanitizeHist(existing?.hist);
    if (!existing || Number(existing.valor) !== valor) {
      hist.push({ d: today, v: valor });
    }
    const boundedHist = hist.slice(-SCHEMA_LIMITS.HIST_MAX);
    const nextFotoIds = [...baseFotoIds, ...uploadedIds].slice(0, SCHEMA_LIMITS.FOTO_IDS_MAX);

    const payload = {
      nome,
      categoria: pickEnum(form.categoria, CATEGORIAS, 'Clube') as Categoria,
      pais,
      temporada,
      uniforme: pickEnum(form.uniforme, UNIFORMES, 'Titular') as Uniforme,
      marca,
      jogador: clampString(form.jogador, SCHEMA_LIMITS.JOGADOR_MAX),
      numero: clampString(form.numero, SCHEMA_LIMITS.NUMERO_MAX),
      tamanho: pickEnum(form.tamanho, TAMANHOS, 'M') as Tamanho,
      estado: pickEnum(form.estado, ESTADOS, 'Excelente') as EstadoConservacao,
      tipo: pickEnum(form.tipo, TIPOS, 'Torcedor') as TipoCamisa,
      ano: clampString(form.ano, SCHEMA_LIMITS.ANO_MAX),
      data: clampString(form.data, SCHEMA_LIMITS.DATA_MAX),
      pago,
      valor,
      historia: clampString(form.historia, SCHEMA_LIMITS.HISTORIA_MAX),
      obs: clampString(form.obs, SCHEMA_LIMITS.OBS_MAX),
      fav: Boolean(existing?.fav),
      rara: Boolean(existing?.rara),
      thumb: newThumb,
      fotoIds: nextFotoIds,
      hist: boundedHist,
    };

    const camisaRef = doc(db, 'users', userId, 'camisas', camisaId);
    if (existing) {
      await updateDoc(camisaRef, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(camisaRef, {
        ownerId: userId,
        ...payload,
        criado: Date.now(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Delete replaced photos after the jersey update succeeds
    if (shouldReplace && existing?.fotoIds?.length) {
      await Promise.all(
        existing.fotoIds
          .filter((oldId) => isValidId(oldId))
          .map((oldId) =>
            deleteDoc(doc(db, 'users', userId, 'fotos', oldId)).catch(() => undefined),
          ),
      );
    }

    return {
      id: camisaId,
      ownerId: userId,
      ...payload,
      criado: existing?.criado ?? Date.now(),
    };
  } catch (err) {
    // Cleanup newly uploaded photos if jersey write fails
    if (uploadedIds.length > 0) {
      await Promise.all(
        uploadedIds.map((id) =>
          deleteDoc(doc(db, 'users', userId, 'fotos', id)).catch(() => undefined),
        ),
      );
    }
    handleFirestoreError(
      err,
      existing ? OperationType.UPDATE : OperationType.CREATE,
      `${camisasCollectionPath(userId)}/${camisaId}`,
    );
  }
}

export async function toggleCamisaFlag(
  userId: string,
  camisaId: string,
  flag: 'fav' | 'rara',
  nextValue: boolean,
): Promise<void> {
  const path = `${camisasCollectionPath(userId)}/${camisaId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'camisas', camisaId), {
      [flag]: nextValue,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCamisaWithFotos(
  userId: string,
  camisa: Camisa,
): Promise<void> {
  const path = `${camisasCollectionPath(userId)}/${camisa.id}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'camisas', camisa.id));
    if (camisa.fotoIds?.length) {
      await Promise.all(
        camisa.fotoIds
          .filter((id) => isValidId(id))
          .map((id) =>
            deleteDoc(doc(db, 'users', userId, 'fotos', id)).catch(() => undefined),
          ),
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function restoreBackupToFirestore(
  userId: string,
  backup: BackupPayload,
  hasExistingProfile: boolean,
  onProgress?: (msg: string) => void,
): Promise<{ importedCamisas: number; importedFotos: number }> {
  let importedFotos = 0;
  let importedCamisas = 0;
  const validPhotoIds = new Set<string>();
  const photoCamisaMap = new Map<string, string>();

  // Map legacy backup foto IDs to camisa IDs where present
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

  // Restore photos first (bounded + compressed)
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

      try {
        const fotoRef = doc(db, 'users', userId, 'fotos', fotoId);
        const existingFoto = await getDoc(fotoRef);
        if (!existingFoto.exists()) {
          await setDoc(fotoRef, {
            ownerId: userId,
            camisaId: targetCamisaId,
            d: compressed,
            order: typeof f.order === 'number' && f.order >= 0 && f.order <= 50 ? f.order : i,
            createdAt: serverTimestamp(),
          });
        }
        validPhotoIds.add(fotoId);
        importedFotos += 1;
        if (onProgress) onProgress(`Restaurando fotos (${importedFotos}/${total})…`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `${fotosCollectionPath(userId)}/${fotoId}`);
      }
    }
  }

  // Restore jerseys
  const totalCamisas = backup.camisas.length;
  for (let i = 0; i < totalCamisas; i += 1) {
    const raw = backup.camisas[i];
    if (!raw || typeof raw !== 'object') continue;
    const camisaId = raw.id && isValidId(raw.id) ? raw.id : uid();
    const nome = clampString(raw.nome, SCHEMA_LIMITS.NOME_MAX);
    const pais = clampString(raw.pais, SCHEMA_LIMITS.PAIS_MAX) || '—';
    const temporada = clampString(raw.temporada, SCHEMA_LIMITS.TEMPORADA_MAX) || '—';
    const marca = clampString(raw.marca, SCHEMA_LIMITS.MARCA_MAX) || '—';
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

    const hist = sanitizeHist(raw.hist);
    const criadoNum = typeof raw.criado === 'number' && raw.criado > 0 ? raw.criado : Date.now() + i;

    const camisaFields = {
      nome,
      categoria: pickEnum(raw.categoria, CATEGORIAS, 'Clube'),
      pais,
      temporada,
      uniforme: pickEnum(raw.uniforme, UNIFORMES, 'Titular'),
      marca,
      jogador: clampString(raw.jogador, SCHEMA_LIMITS.JOGADOR_MAX),
      numero: clampString(raw.numero, SCHEMA_LIMITS.NUMERO_MAX),
      tamanho: pickEnum(raw.tamanho, TAMANHOS, 'M'),
      estado: pickEnum(raw.estado, ESTADOS, 'Excelente'),
      tipo: pickEnum(raw.tipo, TIPOS, 'Torcedor'),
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
      hist,
    };

    try {
      const camisaRef = doc(db, 'users', userId, 'camisas', camisaId);
      const existingCamisa = await getDoc(camisaRef);
      if (existingCamisa.exists()) {
        await updateDoc(camisaRef, {
          ...camisaFields,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(camisaRef, {
          ownerId: userId,
          ...camisaFields,
          criado: criadoNum,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      importedCamisas += 1;
      if (onProgress) onProgress(`Restaurando camisas (${importedCamisas}/${totalCamisas})…`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `${camisasCollectionPath(userId)}/${camisaId}`);
    }
  }

  // Restore profile
  if (backup.perfil && typeof backup.perfil === 'object') {
    await saveCollectorProfile(
      userId,
      clampString(backup.perfil.nome, SCHEMA_LIMITS.PROFILE_NOME_MAX),
      clampString(backup.perfil.bio, SCHEMA_LIMITS.PROFILE_BIO_MAX),
      hasExistingProfile,
    );
  }

  return { importedCamisas, importedFotos };
}
