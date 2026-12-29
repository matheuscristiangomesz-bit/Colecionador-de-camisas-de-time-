import { ArrowLeft, Check, Copy, MapPin, Pencil, Star, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatDateBR, parseStickerTokens, safeImageSrc } from '../lib/format';
import { getFotoById } from '../lib/indexedDbStore';
import {
  type AcervoItem,
  CATEGORY_LABELS,
  type EstadioItem,
  getAlbumProgress,
  getItemDisplayTitle,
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
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'faltam' | 'repetidas' | null>(null);

  useEffect(() => {
    setConfirmDelete(false);
    setActiveIndex(0);
    setCopiedKey(null);
  }, [item.id]);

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
        ? { label: 'Lembranças', value: item.lembrancas }
        : { label: 'Observações', value: item.observacoes };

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
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#93a0bd] hover:text-[#d9b45b] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Voltar para coleção</span>
      </button>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,380px)_1fr] items-start">
        {/* Gallery */}
        <div className="space-y-3">
          <div className="relative aspect-[4/5] w-full bg-[#050a15] border border-[#233252] rounded-xl overflow-hidden">
            {activePhoto ? (
              <img
                src={activePhoto.src}
                alt={
                  activePhoto.label
                    ? `${title} - ${PHOTO_LABEL_MAP[activePhoto.label] ?? activePhoto.label}`
                    : title
                }
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain bg-[#050a15]"
              />
            ) : (
              <ItemPlaceholder
                categoria={item.categoria}
                numero={item.categoria === 'camisa' ? item.numero : undefined}
                className="w-full h-full"
              />
            )}
            {activePhoto?.label && PHOTO_LABEL_MAP[activePhoto.label] && (
              <span className="absolute top-3 left-3 px-2.5 py-1 text-xs font-semibold rounded bg-[#08101f]/90 border border-[#233252] text-[#d9b45b]">
                {PHOTO_LABEL_MAP[activePhoto.label]}
              </span>
            )}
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
                    className={`relative w-16 h-20 rounded-md overflow-hidden border-2 bg-[#050a15] transition-colors cursor-pointer ${
                      selected ? 'border-[#d9b45b]' : 'border-[#233252] hover:border-[#93a0bd]'
                    }`}
                  >
                    <img
                      src={photo.src}
                      alt={photoLabel}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                    {photo.label && PHOTO_LABEL_MAP[photo.label] && (
                      <span className="absolute inset-x-0 bottom-0 bg-[#08101f]/85 text-[9px] font-semibold text-[#eef1f8] py-0.5 text-center truncate">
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

        {/* Details column */}
        <div className="space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#d9b45b]">
              {CATEGORY_LABELS[item.categoria]}
            </p>
            <div className="flex items-start gap-2.5">
              {item.fav && (
                <Star
                  className="w-6 h-6 mt-1.5 text-[#d9b45b] fill-[#d9b45b] shrink-0"
                  aria-label="Favorito"
                />
              )}
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#eef1f8] leading-tight">
                {title}
              </h1>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => void onToggleFav(item)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                item.fav
                  ? 'bg-[#d9b45b]/15 border-[#d9b45b] text-[#d9b45b]'
                  : 'bg-[#101b31] border-[#233252] text-[#eef1f8] hover:border-[#d9b45b]'
              }`}
            >
              <Star className={`w-4 h-4 ${item.fav ? 'fill-[#d9b45b]' : ''}`} aria-hidden="true" />
              <span>{item.fav ? 'Favorito' : 'Favoritar'}</span>
            </button>

            <button
              type="button"
              onClick={() => onEdit(item.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-md bg-[#101b31] border border-[#233252] text-[#eef1f8] hover:border-[#d9b45b] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Pencil className="w-4 h-4 text-[#d9b45b]" aria-hidden="true" />
              <span>Editar</span>
            </button>

            {confirmDelete ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void onDelete(item)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-md bg-[#8e293d] text-[#fff] hover:bg-[#a6344b] transition-colors cursor-pointer whitespace-nowrap"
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
                  className="px-3 py-2 text-sm font-medium rounded-md border border-[#233252] text-[#b8c2d9] hover:text-[#eef1f8] cursor-pointer whitespace-nowrap"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-md bg-[#101b31] border border-[#233252] text-[#e7a6b2] hover:border-[#8e293d] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Excluir</span>
              </button>
            )}
          </div>

          {/* Metadata table */}
          {(metadataRows.length > 0 || (item.categoria === 'jogo' && item.estadioNome)) && (
            <div className="bg-[#101b31] border border-[#233252] rounded-xl p-5 grid gap-4 sm:grid-cols-2">
              {metadataRows.map((row) => (
                <div key={row.label} className="space-y-0.5">
                  <span className="text-xs font-medium text-[#93a0bd]">{row.label}</span>
                  <p className="text-base font-semibold text-[#eef1f8] tabular-nums">{row.value}</p>
                </div>
              ))}

              {item.categoria === 'jogo' && item.estadioNome && (
                <div className="space-y-0.5 sm:col-span-2">
                  <span className="text-xs font-medium text-[#93a0bd]">Estádio</span>
                  {linkedEstadio ? (
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenItem(linkedEstadio.id)}
                        className="inline-flex items-center gap-1.5 text-base font-semibold text-[#d9b45b] hover:text-[#e6c675] transition-colors cursor-pointer"
                      >
                        <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{linkedEstadio.nome}</span>
                      </button>
                    </div>
                  ) : (
                    <p className="text-base font-semibold text-[#eef1f8]">{item.estadioNome}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Album progress & sticker lists */}
          {item.categoria === 'album' && (
            <div className="bg-[#101b31] border border-[#233252] rounded-xl p-5 space-y-5">
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#eef1f8]">Progresso do álbum</span>
                  <span className="text-sm font-bold text-[#d9b45b] tabular-nums">
                    {item.totalFigurinhas > 0
                      ? `${item.tenhoFigurinhas} / ${item.totalFigurinhas} (${albumPct}%)`
                      : `${item.tenhoFigurinhas} figurinhas`}
                  </span>
                </div>
                <div className="h-3 bg-[#08101f] rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-[#d9b45b] rounded-sm transition-all duration-300"
                    style={{ width: `${albumPct}%` }}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#93a0bd]">
                      Faltam ({faltamTokens.length})
                    </span>
                    {item.faltam.trim() && (
                      <button
                        type="button"
                        onClick={() => void handleCopy('faltam', item.faltam)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#d9b45b] hover:text-[#e6c675] cursor-pointer"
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
                  <p className="text-sm text-[#eef1f8] bg-[#0c1528] border border-[#233252] rounded-md p-3 whitespace-pre-wrap break-words tabular-nums">
                    {item.faltam.trim() || 'Nenhuma figurinha pendente listada.'}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#93a0bd]">
                      Repetidas ({repetidasTokens.length})
                    </span>
                    {item.repetidas.trim() && (
                      <button
                        type="button"
                        onClick={() => void handleCopy('repetidas', item.repetidas)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#d9b45b] hover:text-[#e6c675] cursor-pointer"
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
                  <p className="text-sm text-[#eef1f8] bg-[#0c1528] border border-[#233252] rounded-md p-3 whitespace-pre-wrap break-words tabular-nums">
                    {item.repetidas.trim() || 'Nenhuma figurinha repetida listada.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Stadium linked games */}
          {item.categoria === 'estadio' && (
            <div className="bg-[#101b31] border border-[#233252] rounded-xl p-5 space-y-3">
              <h2 className="text-xl font-bold text-[#eef1f8]">
                Jogos que vi neste estádio ({linkedJogos.length})
              </h2>
              {linkedJogos.length === 0 ? (
                <p className="text-sm text-[#93a0bd]">
                  Nenhum jogo vinculado ainda. Ao cadastrar um jogo em "Jogos que já fui" com este
                  nome de estádio, ele aparece aqui automaticamente.
                </p>
              ) : (
                <div className="divide-y divide-[#233252]">
                  {linkedJogos.map((jogo) => (
                    <button
                      key={jogo.id}
                      type="button"
                      onClick={() => onOpenItem(jogo.id)}
                      className="w-full py-3 flex flex-wrap items-center justify-between gap-2 text-left hover:text-[#d9b45b] transition-colors cursor-pointer group"
                    >
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-[#eef1f8] group-hover:text-[#d9b45b] transition-colors truncate">
                          {jogo.times}
                          {jogo.placar ? ` (${jogo.placar})` : ''}
                        </p>
                        <p className="text-xs text-[#93a0bd] tabular-nums truncate">
                          {[jogo.competicao, jogo.data ? formatDateBR(jogo.data) : '']
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#d9b45b] whitespace-nowrap">
                        Ver jogo
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Long text (historia / lembrancas / observacoes) */}
          {longText.value && (
            <div className="bg-[#101b31] border border-[#233252] rounded-xl p-5 space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#93a0bd]">
                {longText.label}
              </h2>
              <p className="text-sm sm:text-base text-[#eef1f8] leading-relaxed whitespace-pre-wrap break-words">
                {longText.value}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
