import { Star } from 'lucide-react';
import { formatDateBR, safeImageSrc } from '../lib/format';
import {
  type AcervoItem,
  CATEGORY_LABELS,
  getAlbumProgress,
  getItemDisplayTitle,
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

function getCardLines(
  item: AcervoItem,
  allItems: AcervoItem[],
): { line1: string; line2: string } {
  switch (item.categoria) {
    case 'camisa':
      return {
        line1: [item.temporada, item.modelo, item.marca].filter(Boolean).join(' · '),
        line2: [
          item.jogador || item.numero ? `${item.jogador} ${item.numero}`.trim() : '',
          item.tamanho ? `Tam. ${item.tamanho}` : '',
          item.estado,
        ]
          .filter(Boolean)
          .join(' · '),
      };
    case 'card':
      return {
        line1: [item.time, item.colecao, item.ano].filter(Boolean).join(' · '),
        line2: [item.numero ? `#${item.numero}` : '', item.marca, item.estado]
          .filter(Boolean)
          .join(' · '),
      };
    case 'album':
      return {
        line1: [item.competicao, item.ano, item.editora].filter(Boolean).join(' · '),
        line2:
          item.totalFigurinhas > 0
            ? `${item.tenhoFigurinhas}/${item.totalFigurinhas} figurinhas`
            : `${item.tenhoFigurinhas} figurinhas`,
      };
    case 'fotoJogador':
      return {
        line1: [item.time, item.local].filter(Boolean).join(' · '),
        line2: item.data ? formatDateBR(item.data) : '',
      };
    case 'jogo':
      return {
        line1: [item.placar, item.competicao].filter(Boolean).join(' · '),
        line2: [item.data ? formatDateBR(item.data) : '', item.estadioNome]
          .filter(Boolean)
          .join(' · '),
      };
    case 'estadio': {
      const count = allItems.filter(
        (other): other is JogoItem =>
          other.categoria === 'jogo' && isItemLinkedToEstadio(other, item),
      ).length;
      return {
        line1: [item.cidade, item.pais].filter(Boolean).join(', '),
        line2: `${count} ${count === 1 ? 'jogo visto' : 'jogos vistos'}`,
      };
    }
  }
}

export function ItemCard({ item, allItems, viewMode = 'grid', onOpen }: ItemCardProps) {
  const thumbSrc = safeImageSrc(item.thumb);
  const title = getItemDisplayTitle(item);
  const { line1, line2 } = getCardLines(item, allItems);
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
        className="group flex bg-[#101b31] border border-[#233252] rounded-lg overflow-hidden hover:border-[#d9b45b] transition-colors"
      >
        <div className="w-24 sm:w-28 aspect-[4/5] shrink-0 bg-[#050a15] overflow-hidden">
          {thumbSrc ? (
            <img
              src={thumbSrc}
              alt={title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain bg-[#050a15]"
            />
          ) : (
            <ItemPlaceholder
              categoria={item.categoria}
              numero={placeholderNumero}
              className="w-full h-full"
            />
          )}
        </div>
        <div className="flex-1 min-w-0 p-4 flex flex-col justify-center gap-1">
          <div className="flex items-center gap-2 min-w-0">
            {item.fav && (
              <Star
                className="w-4 h-4 text-[#d9b45b] fill-[#d9b45b] shrink-0"
                aria-label="Favorito"
              />
            )}
            <h3 className="text-xl font-bold tracking-tight text-[#eef1f8] group-hover:text-[#d9b45b] transition-colors truncate">
              {title}
            </h3>
          </div>
          <p className="text-xs font-medium text-[#d9b45b]/90 truncate">
            {CATEGORY_LABELS[item.categoria]}
          </p>
          {line1 && <p className="text-sm text-[#b8c2d9] tabular-nums truncate">{line1}</p>}
          {line2 && <p className="text-xs text-[#93a0bd] tabular-nums truncate">{line2}</p>}
          {albumPct !== null && item.categoria === 'album' && item.totalFigurinhas > 0 && (
            <div className="mt-1.5 flex items-center gap-2 max-w-xs">
              <div className="flex-1 h-2 bg-[#08101f] rounded-sm overflow-hidden">
                <div
                  className="h-full bg-[#d9b45b] rounded-sm"
                  style={{ width: `${albumPct}%` }}
                />
              </div>
              <span className="text-[11px] font-semibold text-[#d9b45b] tabular-nums">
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
      className="group flex flex-col bg-[#101b31] border border-[#233252] rounded-lg overflow-hidden hover:border-[#d9b45b] transition-colors"
    >
      <div className="aspect-[4/5] w-full bg-[#050a15] overflow-hidden border-b border-[#233252]/70">
        {thumbSrc ? (
          <img
            src={thumbSrc}
            alt={title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain bg-[#050a15] transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <ItemPlaceholder
            categoria={item.categoria}
            numero={placeholderNumero}
            className="w-full h-full"
          />
        )}
      </div>
      <div className="p-3.5 flex flex-col gap-1 flex-1">
        <span className="text-[11px] font-medium text-[#d9b45b]/90 truncate">
          {CATEGORY_LABELS[item.categoria]}
        </span>
        <div className="flex items-center gap-1.5 min-w-0">
          {item.fav && (
            <Star
              className="w-3.5 h-3.5 text-[#d9b45b] fill-[#d9b45b] shrink-0"
              aria-label="Favorito"
            />
          )}
          <h3 className="text-lg font-bold tracking-tight text-[#eef1f8] group-hover:text-[#d9b45b] transition-colors truncate">
            {title}
          </h3>
        </div>
        {line1 && <p className="text-xs text-[#b8c2d9] tabular-nums truncate">{line1}</p>}
        {line2 && <p className="text-xs text-[#93a0bd] tabular-nums truncate">{line2}</p>}
        {albumPct !== null && item.categoria === 'album' && item.totalFigurinhas > 0 && (
          <div className="mt-auto pt-2 flex items-center gap-2">
            <div className="flex-1 h-2 bg-[#08101f] rounded-sm overflow-hidden">
              <div
                className="h-full bg-[#d9b45b] rounded-sm"
                style={{ width: `${albumPct}%` }}
              />
            </div>
            <span className="text-[11px] font-semibold text-[#d9b45b] tabular-nums">
              {albumPct}%
            </span>
          </div>
        )}
      </div>
    </a>
  );
}
