import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  MapPin,
  Maximize2,
  Pencil,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatDateBR, parseStickerTokens, safeImageSrc } from '../lib/format';
import { getFotoById } from '../lib/indexedDbStore';
import { getMuseumRoom } from '../lib/museum';
import {
  type AcervoItem,
  CATEGORY_LABELS,
  type EstadioItem,
  getAlbumProgress,
  getItemDisplayTitle,
  getItemDisplayYear,
  isItemLinkedToEstadio,
  type JogoItem,
} from '../types/acervo';
import { ItemPlaceholder } from './ItemPlaceholder';

interface ItemDetailViewProps {
  item: AcervoItem;
  allItems: AcervoItem[];
  onBack: () => void;
  onEdit: (id: string) => void;
  onOpenItem: (id: string) => void;
  onToggleFav: (item: AcervoItem) => Promise<void>;
  onDelete: (item: AcervoItem) => Promise<void>;
}

interface GalleryPhoto {
  id: string;
  src: string;
  label?: string;
}

const PHOTO_LABEL_MAP: Record<string, string> = {
  frente: 'Frente',
  costas: 'Costas',
  ingresso: 'Ingresso',
  dia: 'Foto do dia',
};

function getMetadataRows(item: AcervoItem): Array<{ label: string; value: string }> {
  switch (item.categoria) {
    case 'camisa':
      return [
        { label: 'Temporada', value: item.temporada },
        { label: 'Modelo', value: item.modelo },
        { label: 'Marca', value: item.marca },
        { label: 'Jogador', value: item.jogador },
        { label: 'Número', value: item.numero },
        { label: 'Tamanho', value: item.tamanho },
        { label: 'Conservação', value: item.estado },
      ].filter((r) => Boolean(r.value));
    case 'card':
      return [
        { label: 'Time', value: item.time },
        { label: 'Coleção', value: item.colecao },
        { label: 'Ano', value: item.ano },
        { label: 'Número', value: item.numero },
        { label: 'Fabricante', value: item.marca },
        { label: 'Conservação', value: item.estado },
      ].filter((r) => Boolean(r.value));
    case 'album':
      return [
        { label: 'Competição', value: item.competicao },
        { label: 'Ano', value: item.ano },
        { label: 'Editora', value: item.editora },
      ].filter((r) => Boolean(r.value));
    case 'fotoJogador':
      return [
        { label: 'Time', value: item.time },
        { label: 'Data', value: item.data ? formatDateBR(item.data) : '' },
        { label: 'Local', value: item.local },
      ].filter((r) => Boolean(r.value));
    case 'jogo':
      return [
        { label: 'Placar', value: item.placar },
        { label: 'Competição', value: item.competicao },
        { label: 'Data', value: item.data ? formatDateBR(item.data) : '' },
        { label: 'Com quem fui', value: item.comQuemFui },
      ].filter((r) => Boolean(r.value));
    case 'estadio':
      return [
        { label: 'Cidade', value: item.cidade },
        { label: 'País', value: item.pais },
      ].filter((r) => Boolean(r.value));
  }
}

export function ItemDetailView({
  item,
  allItems,
  onBack,
  onEdit,
  onOpenItem,
  onToggleFav,
  onDelete,
}: ItemDetailViewProps) {
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'faltam' | 'repetidas' | null>(null);

  useEffect(() => {
    setConfirmDelete(false);
    setActiveIndex(0);
    setLightboxOpen(false);
    setCopiedKey(null);
  }, [item.id]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight' && photos.length > 1) {
        setActiveIndex((prev) => (prev + 1) % photos.length);
      }
      if (e.key === 'ArrowLeft' && photos.length > 1) {
        setActiveIndex((prev) => (prev - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, photos.length]);

  useEffect(() => {
    let active = true;
    const idsToLoad: Array<{ id: string; fallbackLabel?: string }> = [];

    if (item.categoria === 'jogo' && item.ingressoFotoId) {
      idsToLoad.push({ id: item.ingressoFotoId, fallbackLabel: 'ingresso' });
    }
    for (const fid of item.fotoIds ?? []) {
      if (!idsToLoad.some((x) => x.id === fid)) {
        idsToLoad.push({ id: fid });
      }
    }

    if (idsToLoad.length === 0) {
      const thumb = safeImageSrc(item.thumb);
      setPhotos(thumb ? [{ id: 'thumb', src: thumb }] : []);
      return () => {
        active = false;
      };
    }

    Promise.all(
      idsToLoad.map(async ({ id, fallbackLabel }): Promise<GalleryPhoto | null> => {
        const row = await getFotoById(id);
        if (!row || !safeImageSrc(row.d)) return null;
        return {
          id: row.id,
          src: row.d,
          label: row.label ?? fallbackLabel,
        };
      }),
    ).then((loaded) => {
      if (!active) return;
      const valid = loaded.filter((x): x is GalleryPhoto => x !== null);
      if (valid.length > 0) {
        setPhotos(valid);
      } else {
        const thumb = safeImageSrc(item.thumb);
        setPhotos(thumb ? [{ id: 'thumb', src: thumb }] : []);
      }
    });

    return () => {
      active = false;
    };
  }, [item]);

  const title = getItemDisplayTitle(item);
  const year = getItemDisplayYear(item);
  const room = getMuseumRoom(item.categoria);
  const metadataRows = useMemo(() => getMetadataRows(item), [item]);

  const linkedEstadio = useMemo<EstadioItem | undefined>(() => {
    if (item.categoria !== 'jogo') return undefined;
    return allItems.find(
      (other): other is EstadioItem =>
        other.categoria === 'estadio' && isItemLinkedToEstadio(item, other),
    );
  }, [item, allItems]);

  const linkedJogos = useMemo<JogoItem[]>(() => {
    if (item.categoria !== 'estadio') return [];
    return allItems
      .filter(
        (other): other is JogoItem =>
          other.categoria === 'jogo' && isItemLinkedToEstadio(other, item),
      )
      .sort((a, b) => {
        if (a.data && b.data) return b.data.localeCompare(a.data);
        return (b.criado || 0) - (a.criado || 0);
      });
  }, [item, allItems]);

  const albumPct = item.categoria === 'album' ? getAlbumProgress(item) : 0;
  const faltamTokens = useMemo(
    () => (item.categoria === 'album' ? parseStickerTokens(item.faltam) : []),
    [item],
  );
  const repetidasTokens = useMemo(
    () => (item.categoria === 'album' ? parseStickerTokens(item.repetidas) : []),
    [item],
  );

  const longText =
    item.categoria === 'fotoJogador'
      ? { label: 'História daquele momento', value: item.historia }
      : item.categoria === 'jogo'
        ? { label: 'Lembranças da partida', value: item.lembrancas }
        : { label: 'História e observações', value: item.observacoes };

  const activePhoto = photos[activeIndex] ?? photos[0] ?? null;

  const handleCopy = async (key: 'faltam' | 'repetidas', text: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard API may be blocked in some contexts; ignore silently.
    }
  };

  return (
    <div className="animate-museum-enter space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#c8c3b6] hover:text-[#e5c676] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4 text-[#d4af55]" aria-hidden="true" />
        <span>Voltar para {room.salaTitle}</span>
      </button>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,430px)_1fr] items-start">
        {/* Framed exhibit showcase with overhead spotlight */}
        <div className="space-y-3">
          <div className="relative rounded-lg bg-[#0b1222] border border-[#d4af55]/45 p-3 sm:p-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden">
            {/* Gallery spotlight beam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-56"
              style={{
                background:
                  'radial-gradient(ellipse 75% 85% at 50% 0%, rgba(240, 218, 154, 0.28), transparent 72%)',
              }}
            />
            <div className="relative z-10 flex justify-center mb-3">
              <div
                aria-hidden="true"
                className="w-14 h-1 rounded-full bg-gradient-to-r from-[#6e541c] via-[#f0da9a] to-[#6e541c]"
              />
            </div>

            <div className="relative z-10 p-2 border border-[#d4af55]/50 bg-[#121928] shadow-[inset_0_0_0_1px_rgba(255,245,210,0.16)]">
              <div className="relative aspect-[4/5] w-full bg-[#050911] overflow-hidden">
                {activePhoto ? (
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label="Ampliar foto"
                    className="w-full h-full block cursor-zoom-in focus-visible:outline-none"
                  >
                    <img
                      src={activePhoto.src}
                      alt={
                        activePhoto.label
                          ? `${title} - ${PHOTO_LABEL_MAP[activePhoto.label] ?? activePhoto.label}`
                          : title
                      }
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain bg-[#050911]"
                    />
                  </button>
                ) : (
                  <ItemPlaceholder
                    categoria={item.categoria}
                    numero={item.categoria === 'camisa' ? item.numero : undefined}
                    className="w-full h-full"
                  />
                )}

                {activePhoto?.label && PHOTO_LABEL_MAP[activePhoto.label] && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 text-xs font-medium rounded-sm bg-[#070c16]/90 border border-[#d4af55]/45 text-[#e5c676]">
                    {PHOTO_LABEL_MAP[activePhoto.label]}
                  </span>
                )}

                {activePhoto && (
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-sm bg-[#070c16]/90 border border-[#d4af55]/45 text-[#f2eee4] hover:border-[#e5c676] hover:text-[#e5c676] transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ampliar</span>
                  </button>
                )}
              </div>
            </div>

            {/* Engraved brass caption beneath frame */}
            <div className="relative z-10 mt-3 rounded-sm px-3 py-2 exhibit-plate flex items-center justify-between gap-2 text-xs text-[#c8c3b6]">
              <span className="truncate font-museum text-base font-semibold text-[#f2eee4]">
                {title}
              </span>
              {year && <span className="tabular-nums text-[#d4af55] shrink-0">{year}</span>}
            </div>
          </div>

          {photos.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {photos.map((photo, idx) => {
                const selected = idx === activeIndex;
                const photoLabel = photo.label
                  ? PHOTO_LABEL_MAP[photo.label] ?? photo.label
                  : `Foto ${idx + 1}`;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={photoLabel}
                    aria-pressed={selected}
                    className={`relative w-16 h-20 rounded-sm overflow-hidden border-2 bg-[#050911] transition-colors cursor-pointer ${
                      selected ? 'border-[#e5c676]' : 'border-[#26344f] hover:border-[#9d9a92]'
                    }`}
                  >
                    <img
                      src={photo.src}
                      alt={photoLabel}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                    {photo.label && PHOTO_LABEL_MAP[photo.label] && (
                      <span className="absolute inset-x-0 bottom-0 bg-[#070c16]/90 text-[9px] font-medium text-[#f2eee4] py-0.5 text-center truncate">
                        {photo.label === 'ingresso'
                          ? 'Ingresso'
                          : photo.label === 'frente'
                            ? 'Frente'
                            : photo.label === 'costas'
                              ? 'Costas'
                              : 'Dia'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Accession plaque & curatorial details */}
        <div className="space-y-6">
          <div className="space-y-2 pb-5 border-b border-[#d4af55]/25">
            <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#d4af55]">
              {room.roman} · {CATEGORY_LABELS[item.categoria]}
            </p>
            <div className="flex items-start gap-2.5">
              {item.fav && (
                <Star
                  className="w-6 h-6 mt-2 text-[#e5c676] fill-[#e5c676] shrink-0"
                  aria-label="Favorito"
                />
              )}
              <h1 className="font-museum text-4xl sm:text-5xl font-semibold text-[#f2eee4] leading-[1.08]">
                {title}
              </h1>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => void onToggleFav(item)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
                item.fav
                  ? 'bg-[#d4af55]/15 border-[#d4af55] text-[#e5c676]'
                  : 'bg-[#0e1627] border-[#26344f] text-[#f2eee4] hover:border-[#d4af55]'
              }`}
            >
              <Star className={`w-4 h-4 ${item.fav ? 'fill-[#e5c676]' : ''}`} aria-hidden="true" />
              <span>{item.fav ? 'Favorito' : 'Favoritar'}</span>
            </button>

            <button
              type="button"
              onClick={() => onEdit(item.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-md bg-[#0e1627] border border-[#26344f] text-[#f2eee4] hover:border-[#d4af55] transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              <Pencil className="w-4 h-4 text-[#d4af55]" aria-hidden="true" />
              <span>Editar</span>
            </button>

            {confirmDelete ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void onDelete(item)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-md bg-[#8e293d] text-[#fff] hover:bg-[#a6344b] transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {item.categoria === 'estadio' && linkedJogos.length > 0
                      ? 'Confirmar exclusão (mantém jogos)'
                      : 'Confirmar exclusão'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-2 text-sm font-medium rounded-md border border-[#26344f] text-[#c8c3b6] hover:text-[#f2eee4] cursor-pointer whitespace-nowrap min-h-[40px]"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-md bg-[#0e1627] border border-[#26344f] text-[#e7a6b2] hover:border-[#8e293d] transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Excluir</span>
              </button>
            )}
          </div>

          {/* Museum accession definition list */}
          {(metadataRows.length > 0 || (item.categoria === 'jogo' && item.estadioNome)) && (
            <dl className="rounded-xl border border-[#d4af55]/30 bg-[#0b1222] divide-y divide-[#26344f]/70">
              {metadataRows.map((row) => (
                <div
                  key={row.label}
                  className="px-5 py-3.5 grid grid-cols-[120px_1fr] sm:grid-cols-[150px_1fr] gap-3 items-baseline"
                >
                  <dt className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#9d9a92]">
                    {row.label}
                  </dt>
                  <dd className="text-sm sm:text-base font-medium text-[#f2eee4] tabular-nums">
                    {row.value}
                  </dd>
                </div>
              ))}

              {item.categoria === 'jogo' && item.estadioNome && (
                <div className="px-5 py-3.5 grid grid-cols-[120px_1fr] sm:grid-cols-[150px_1fr] gap-3 items-baseline">
                  <dt className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#9d9a92]">
                    Estádio
                  </dt>
                  <dd>
                    {linkedEstadio ? (
                      <button
                        type="button"
                        onClick={() => onOpenItem(linkedEstadio.id)}
                        className="inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold text-[#e5c676] hover:text-[#f0da9a] transition-colors cursor-pointer"
                      >
                        <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{linkedEstadio.nome}</span>
                      </button>
                    ) : (
                      <span className="text-sm sm:text-base font-medium text-[#f2eee4]">
                        {item.estadioNome}
                      </span>
                    )}
                  </dd>
                </div>
              )}
            </dl>
          )}

          {/* Editorial story / memories plaque */}
          {longText.value && (
            <div className="rounded-xl border border-[#d4af55]/30 bg-[#0b1222] p-6 space-y-2.5">
              <h2 className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#d4af55]">
                {longText.label}
              </h2>
              <p className="font-museum text-xl sm:text-[1.35rem] text-[#f2eee4] leading-relaxed whitespace-pre-wrap break-words max-w-prose">
                {longText.value}
              </p>
            </div>
          )}

          {/* Album progress & sticker lists */}
          {item.categoria === 'album' && (
            <div className="rounded-xl border border-[#d4af55]/30 bg-[#0b1222] p-5 space-y-5">
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#f2eee4]">Progresso do álbum</span>
                  <span className="text-sm font-bold text-[#e5c676] tabular-nums">
                    {item.totalFigurinhas > 0
                      ? `${item.tenhoFigurinhas} / ${item.totalFigurinhas} (${albumPct}%)`
                      : `${item.tenhoFigurinhas} figurinhas`}
                  </span>
                </div>
                <div className="h-2.5 bg-[#050911] rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-[#d4af55] rounded-sm transition-all duration-300"
                    style={{ width: `${albumPct}%` }}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#9d9a92]">
                      Faltam ({faltamTokens.length})
                    </span>
                    {item.faltam.trim() && (
                      <button
                        type="button"
                        onClick={() => void handleCopy('faltam', item.faltam)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#e5c676] hover:text-[#f0da9a] cursor-pointer"
                      >
                        {copiedKey === 'faltam' ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-[#f2eee4] bg-[#070c16] border border-[#26344f] rounded-md p-3 whitespace-pre-wrap break-words tabular-nums">
                    {item.faltam.trim() || 'Nenhuma figurinha pendente listada.'}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#9d9a92]">
                      Repetidas ({repetidasTokens.length})
                    </span>
                    {item.repetidas.trim() && (
                      <button
                        type="button"
                        onClick={() => void handleCopy('repetidas', item.repetidas)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#e5c676] hover:text-[#f0da9a] cursor-pointer"
                      >
                        {copiedKey === 'repetidas' ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-[#f2eee4] bg-[#070c16] border border-[#26344f] rounded-md p-3 whitespace-pre-wrap break-words tabular-nums">
                    {item.repetidas.trim() || 'Nenhuma figurinha repetida listada.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Stadium linked games */}
          {item.categoria === 'estadio' && (
            <div className="rounded-xl border border-[#d4af55]/30 bg-[#0b1222] p-5 space-y-3">
              <h2 className="font-museum text-2xl font-semibold text-[#f2eee4]">
                Jogos que vi neste estádio ({linkedJogos.length})
              </h2>
              {linkedJogos.length === 0 ? (
                <p className="text-sm text-[#9d9a92]">
                  Nenhum jogo vinculado ainda. Ao cadastrar um jogo em &quot;Jogos que já fui&quot; com este
                  nome de estádio, ele aparece aqui automaticamente.
                </p>
              ) : (
                <div className="divide-y divide-[#26344f]">
                  {linkedJogos.map((jogo) => (
                    <button
                      key={jogo.id}
                      type="button"
                      onClick={() => onOpenItem(jogo.id)}
                      className="w-full py-3 flex flex-wrap items-center justify-between gap-2 text-left hover:text-[#e5c676] transition-colors cursor-pointer group"
                    >
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-[#f2eee4] group-hover:text-[#e5c676] transition-colors truncate">
                          {jogo.times}
                          {jogo.placar ? ` (${jogo.placar})` : ''}
                        </p>
                        <p className="text-xs text-[#9d9a92] tabular-nums truncate">
                          {[jogo.competicao, jogo.data ? formatDateBR(jogo.data) : '']
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#e5c676] whitespace-nowrap">
                        Ver peça
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Zoom Lightbox */}
      {lightboxOpen && activePhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Foto ampliada de ${title}`}
          className="fixed inset-0 z-50 bg-[#03050a]/95 backdrop-blur-sm flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-5xl w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between gap-4 text-[#f2eee4]">
              <p className="font-museum text-xl sm:text-2xl truncate">
                {title}
                {activePhoto.label && PHOTO_LABEL_MAP[activePhoto.label]
                  ? ` · ${PHOTO_LABEL_MAP[activePhoto.label]}`
                  : ''}
              </p>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Fechar ampliação"
                className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#d4af55]/45 text-[#f2eee4] hover:border-[#e5c676] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative w-full max-h-[78vh] flex items-center justify-center border border-[#d4af55]/40 bg-[#050911] rounded-md overflow-hidden p-2">
              <img
                src={activePhoto.src}
                alt={title}
                referrerPolicy="no-referrer"
                className="max-h-[74vh] w-auto object-contain"
              />

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Foto anterior"
                    onClick={() =>
                      setActiveIndex((prev) => (prev - 1 + photos.length) % photos.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#070c16]/85 border border-[#d4af55]/45 text-[#f2eee4] flex items-center justify-center hover:border-[#e5c676] cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Próxima foto"
                    onClick={() => setActiveIndex((prev) => (prev + 1) % photos.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#070c16]/85 border border-[#d4af55]/45 text-[#f2eee4] flex items-center justify-center hover:border-[#e5c676] cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {photos.length > 1 && (
              <p className="text-xs text-[#c8c3b6] tabular-nums">
                {activeIndex + 1} / {photos.length}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
