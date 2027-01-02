import { Star } from 'lucide-react';
import { formatDateBR, safeImageSrc } from '../lib/format';
import {
  type AcervoItem,
  CATEGORY_SINGULAR,
  getAlbumProgress,
  getItemDisplayTitle,
  getItemDisplayYear,
  isItemLinkedToEstadio,
  type JogoItem,
} from '../types/acervo';
import { ItemPlaceholder } from './ItemPlaceholder';

interface ItemCardProps {
  item: AcervoItem;
  allItems: AcervoItem[];
  viewMode?: 'grid' | 'list';
  onOpen: (id: string) => void;
}

function getExhibitDetails(
  item: AcervoItem,
  allItems: AcervoItem[],
): { year: string; details: string } {
  const year = getItemDisplayYear(item);
  switch (item.categoria) {
    case 'camisa':
      return {
        year: item.temporada,
        details: [
          item.modelo,
          item.marca,
          item.jogador || item.numero ? `${item.jogador} ${item.numero}`.trim() : '',
          item.tamanho ? `Tam. ${item.tamanho}` : '',
        ]
          .filter(Boolean)
          .join(' · '),
      };
    case 'card':
      return {
        year: item.ano,
        details: [item.time, item.colecao, item.numero ? `#${item.numero}` : '', item.marca]
          .filter(Boolean)
          .join(' · '),
      };
    case 'album':
      return {
        year: item.ano,
        details: [
          item.competicao,
          item.editora,
          item.totalFigurinhas > 0
            ? `${item.tenhoFigurinhas}/${item.totalFigurinhas} fig.`
            : `${item.tenhoFigurinhas} fig.`,
        ]
          .filter(Boolean)
          .join(' · '),
      };
    case 'fotoJogador':
      return {
        year: item.data ? formatDateBR(item.data) : '',
        details: [item.time, item.local].filter(Boolean).join(' · '),
      };
    case 'jogo':
      return {
        year: item.data ? formatDateBR(item.data) : '',
        details: [item.placar, item.competicao, item.estadioNome]
          .filter(Boolean)
          .join(' · '),
      };
    case 'estadio': {
      const count = allItems.filter(
        (other): other is JogoItem =>
          other.categoria === 'jogo' && isItemLinkedToEstadio(other, item),
      ).length;
      return {
        year: '',
        details: [
          [item.cidade, item.pais].filter(Boolean).join(', '),
          `${count} ${count === 1 ? 'jogo visto' : 'jogos vistos'}`,
        ]
          .filter(Boolean)
          .join(' · '),
      };
    }
    default:
      return { year, details: '' };
  }
}

export function ItemCard({ item, allItems, viewMode = 'grid', onOpen }: ItemCardProps) {
  const thumbSrc = safeImageSrc(item.thumb);
  const title = getItemDisplayTitle(item);
  const { year, details } = getExhibitDetails(item, allItems);
  const albumPct = item.categoria === 'album' ? getAlbumProgress(item) : null;
  const placeholderNumero = item.categoria === 'camisa' ? item.numero : undefined;

  if (viewMode === 'list') {
    return (
      <a
        href={`#item-${item.id}`}
        onClick={(e) => {
          e.preventDefault();
          onOpen(item.id);
        }}
        className="museum-exhibit group relative flex bg-[#0b1222] border border-[#d4af55]/30 rounded-lg overflow-hidden hover:border-[#e5c676]/85 focus-visible:border-[#e5c676] shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
      >
        {/* Framed mini vitrine */}
        <div className="w-24 sm:w-32 shrink-0 p-2 bg-[#070c16] border-r border-[#d4af55]/20 flex items-center justify-center">
          <div className="w-full aspect-[4/5] border border-[#d4af55]/35 bg-[#050911] p-1 overflow-hidden">
            {thumbSrc ? (
              <img
                src={thumbSrc}
                alt={title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain bg-[#050911]"
              />
            ) : (
              <ItemPlaceholder
                categoria={item.categoria}
                numero={placeholderNumero}
                className="w-full h-full"
              />
            )}
          </div>
        </div>

        {/* Exhibit plaque info */}
        <div className="flex-1 min-w-0 p-4 sm:p-5 flex flex-col justify-center gap-1">
          <p className="text-[11px] tracking-[0.14em] uppercase text-[#d4af55]/90 truncate">
            {CATEGORY_SINGULAR[item.categoria]}
            {year ? ` · ${year}` : ''}
          </p>
          <div className="flex items-center gap-2 min-w-0">
            {item.fav && (
              <Star
                className="w-4 h-4 text-[#e5c676] fill-[#e5c676] shrink-0"
                aria-label="Favorito"
              />
            )}
            <h3 className="font-museum text-2xl font-semibold text-[#f2eee4] group-hover:text-[#e5c676] transition-colors truncate leading-snug">
              {title}
            </h3>
          </div>
          {details && (
            <p className="text-xs sm:text-sm text-[#c8c3b6] tabular-nums truncate">{details}</p>
          )}
          {albumPct !== null && item.categoria === 'album' && item.totalFigurinhas > 0 && (
            <div className="mt-2 flex items-center gap-2.5 max-w-xs">
              <div className="flex-1 h-1.5 bg-[#050911] rounded-sm overflow-hidden">
                <div
                  className="h-full bg-[#d4af55] rounded-sm"
                  style={{ width: `${albumPct}%` }}
                />
              </div>
              <span className="text-[11px] font-semibold text-[#e5c676] tabular-nums">
                {albumPct}%
              </span>
            </div>
          )}
        </div>
      </a>
    );
  }

  return (
    <a
      href={`#item-${item.id}`}
      onClick={(e) => {
        e.preventDefault();
        onOpen(item.id);
      }}
      className="museum-exhibit group relative flex flex-col items-center p-3 pb-3.5 rounded-lg bg-[#0b1222] border border-[#26344f] hover:border-[#d4af55]/75 focus-visible:border-[#e5c676] shadow-[0_14px_34px_rgba(0,0,0,0.5)] overflow-hidden"
    >
      {/* Focused gallery wall spotlight falling on the frame */}
      <div
        aria-hidden="true"
        className="museum-exhibit-spot pointer-events-none absolute inset-x-0 top-0 h-52"
        style={{
          background:
            'radial-gradient(ellipse 72% 85% at 50% 0%, rgba(240, 218, 154, 0.24), transparent 72%)',
        }}
      />

      {/* Brass mini track light */}
      <div
        aria-hidden="true"
        className="relative z-10 w-8 h-1 rounded-full bg-gradient-to-r from-[#6e541c] via-[#f0da9a] to-[#6e541c] opacity-80 mb-2.5"
      />

      {/* Double-matted antique museum frame / vitrine */}
      <div className="relative z-10 w-full p-1.5 rounded-sm border border-[#d4af55]/45 group-hover:border-[#e5c676]/85 bg-[#121928] shadow-[inset_0_0_0_1px_rgba(255,240,200,0.12),0_10px_24px_rgba(0,0,0,0.65)] transition-colors">
        <div className="aspect-[4/5] w-full bg-[#050911] border border-[#03050a] overflow-hidden relative">
          {thumbSrc ? (
            <img
              src={thumbSrc}
              alt={title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain bg-[#050911] transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <ItemPlaceholder
              categoria={item.categoria}
              numero={placeholderNumero}
              className="w-full h-full"
            />
          )}
          {/* Subtle glass reflection sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(135deg, rgba(255,250,235,0.05) 0%, transparent 42%)',
            }}
          />
        </div>
      </div>

      {/* Museum plaque beneath the framed exhibit */}
      <div className="relative z-10 w-full mt-3 px-3 py-2.5 rounded-sm exhibit-plate flex flex-col gap-0.5 flex-1">
        <div className="flex items-center justify-between gap-2 text-[10px] tracking-[0.14em] uppercase text-[#d4af55]/90">
          <span className="truncate">{CATEGORY_SINGULAR[item.categoria]}</span>
          {year && <span className="tabular-nums shrink-0">{year}</span>}
        </div>

        <div className="flex items-center gap-1.5 min-w-0 mt-0.5">
          {item.fav && (
            <Star
              className="w-3.5 h-3.5 text-[#e5c676] fill-[#e5c676] shrink-0"
              aria-label="Favorito"
            />
          )}
          <h3 className="font-museum text-xl font-semibold text-[#f2eee4] group-hover:text-[#f0da9a] transition-colors truncate leading-snug">
            {title}
          </h3>
        </div>

        {details && (
          <p className="text-[11px] text-[#c8c3b6]/90 tabular-nums truncate mt-0.5">
            {details}
          </p>
        )}

        {albumPct !== null && item.categoria === 'album' && item.totalFigurinhas > 0 && (
          <div className="mt-auto pt-2 flex items-center gap-2">
            <div className="flex-1 h-1.5 bg-[#050911] rounded-sm overflow-hidden">
              <div
                className="h-full bg-[#d4af55] rounded-sm"
                style={{ width: `${albumPct}%` }}
              />
            </div>
            <span className="text-[10px] font-semibold text-[#e5c676] tabular-nums">
              {albumPct}%
            </span>
          </div>
        )}
      </div>
    </a>
  );
}
