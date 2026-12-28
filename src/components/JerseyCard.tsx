import { Star } from 'lucide-react';
import { safeImageSrc } from '../lib/format';
import { type Camisa, ITEM_KIND_LABELS, type ItemKind, normalizeItemKind } from '../types/collection';

export function JerseyPlaceholder({
  kind = 'Camisa',
  numero,
  className = '',
}: {
  kind?: ItemKind;
  numero?: string;
  className?: string;
}) {
  return (
    <div
      className={`bg-[#050a15] flex flex-col items-center justify-center text-[#93a0bd] select-none ${className}`}
    >
      {kind === 'Card' ? (
        <svg viewBox="0 0 120 140" className="w-16 h-16 opacity-65" fill="none" aria-hidden="true">
          <rect
            x="24"
            y="14"
            width="72"
            height="112"
            rx="7"
            fill="#101b31"
            stroke="#2f436b"
            strokeWidth="2.5"
          />
          <rect
            x="32"
            y="22"
            width="56"
            height="68"
            rx="3"
            fill="#08101f"
            stroke="#d9b45b"
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
          <polygon
            points="60,42 64,53 76,53 66,60 70,72 60,65 50,72 54,60 44,53 56,53"
            fill="none"
            stroke="#d9b45b"
            strokeOpacity="0.7"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="36" y1="102" x2="84" y2="102" stroke="#2f436b" strokeWidth="3" strokeLinecap="round" />
          <line x1="42" y1="112" x2="78" y2="112" stroke="#2f436b" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ) : kind === 'Miniatura' ? (
        <svg viewBox="0 0 140 100" className="w-20 h-16 opacity-65" fill="none" aria-hidden="true">
          <path
            d="M16 62 L24 46 L48 42 L64 28 L94 28 L112 44 L124 48 L126 62 Z"
            fill="#101b31"
            stroke="#2f436b"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M52 42 L66 31 L90 31 L104 42 Z"
            fill="#08101f"
            stroke="#d9b45b"
            strokeOpacity="0.5"
            strokeWidth="1.5"
          />
          <circle cx="40" cy="64" r="11" fill="#08101f" stroke="#d9b45b" strokeOpacity="0.75" strokeWidth="2.5" />
          <circle cx="40" cy="64" r="4" fill="#2f436b" />
          <circle cx="100" cy="64" r="11" fill="#08101f" stroke="#d9b45b" strokeOpacity="0.75" strokeWidth="2.5" />
          <circle cx="100" cy="64" r="4" fill="#2f436b" />
        </svg>
      ) : (
        <svg viewBox="0 0 120 130" className="w-16 h-16 opacity-60" fill="none" aria-hidden="true">
          <path
            d="M36 22 L48 16 C53 24 67 24 72 16 L84 22 L106 38 L95 62 L84 54 L84 114 L36 114 L36 54 L25 62 L14 38 Z"
            fill="#101b31"
            stroke="#2f436b"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {numero ? (
            <text
              x="60"
              y="72"
              textAnchor="middle"
              fill="#d9b45b"
              fillOpacity="0.8"
              fontFamily="Barlow Condensed, Impact, sans-serif"
              fontWeight="700"
              fontSize="28"
            >
              {numero.slice(0, 3)}
            </text>
          ) : null}
        </svg>
      )}
      <span className="text-[11px] text-[#93a0bd]/80 mt-1">Sem foto</span>
    </div>
  );
}

interface JerseyCardProps {
  camisa: Camisa;
  viewMode?: 'grid' | 'list';
  onOpen: (id: string) => void;
}

export function JerseyCard({ camisa, viewMode = 'grid', onOpen }: JerseyCardProps) {
  const kind = normalizeItemKind(camisa.col);
  const thumbSrc = safeImageSrc(camisa.thumb);
  const primaryMeta = [camisa.temporada, camisa.uniforme, camisa.marca].filter(Boolean).join(' · ');
  const secondaryMeta =
    camisa.jogador || camisa.numero
      ? `${camisa.jogador}${camisa.jogador && camisa.numero ? ' ' : ''}${camisa.numero}`
      : '';

  if (viewMode === 'list') {
    return (
      <a
        href={`#camisa-${camisa.id}`}
        onClick={(e) => {
          e.preventDefault();
          onOpen(camisa.id);
        }}
        className="group flex bg-[#101b31] border border-[#233252] rounded-lg overflow-hidden hover:border-[#d9b45b] transition-colors"
      >
        <div className="w-24 sm:w-28 aspect-[4/5] shrink-0 bg-[#050a15] overflow-hidden">
          {thumbSrc ? (
            <img
              src={thumbSrc}
              alt={`${ITEM_KIND_LABELS[kind]}: ${camisa.nome} ${camisa.temporada}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain bg-[#050a15]"
            />
          ) : (
            <JerseyPlaceholder kind={kind} numero={camisa.numero} className="w-full h-full" />
          )}
        </div>
        <div className="flex-1 min-w-0 p-4 flex flex-col justify-center gap-1">
          <div className="flex items-center gap-2 min-w-0">
            {camisa.fav && (
              <Star
                className="w-4 h-4 text-[#d9b45b] fill-[#d9b45b] shrink-0"
                aria-label="Favorito"
              />
            )}
            <h3 className="text-xl font-bold tracking-tight text-[#eef1f8] group-hover:text-[#d9b45b] transition-colors truncate">
              {camisa.nome}
            </h3>
          </div>
          <p className="text-xs font-medium text-[#d9b45b]/90 truncate">
            {ITEM_KIND_LABELS[kind]}
          </p>
          {primaryMeta && (
            <p className="text-sm text-[#b8c2d9] tabular-nums truncate">{primaryMeta}</p>
          )}
          <p className="text-xs text-[#93a0bd] truncate">
            {[secondaryMeta, camisa.estado, camisa.rara ? 'Raro' : ''].filter(Boolean).join(' · ')}
          </p>
        </div>
      </a>
    );
  }

  return (
    <a
      href={`#camisa-${camisa.id}`}
      onClick={(e) => {
        e.preventDefault();
        onOpen(camisa.id);
      }}
      className="group flex flex-col bg-[#101b31] border border-[#233252] rounded-lg overflow-hidden hover:border-[#d9b45b] transition-colors"
    >
      <div className="aspect-[4/5] w-full bg-[#050a15] overflow-hidden border-b border-[#233252]/70">
        {thumbSrc ? (
          <img
            src={thumbSrc}
            alt={`${ITEM_KIND_LABELS[kind]}: ${camisa.nome} ${camisa.temporada}`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain bg-[#050a15] transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <JerseyPlaceholder kind={kind} numero={camisa.numero} className="w-full h-full" />
        )}
      </div>
      <div className="p-3.5 flex flex-col gap-1">
        <span className="text-[11px] font-medium text-[#d9b45b]/90 truncate">
          {ITEM_KIND_LABELS[kind]}
        </span>
        <div className="flex items-center gap-1.5 min-w-0">
          {camisa.fav && (
            <Star
              className="w-3.5 h-3.5 text-[#d9b45b] fill-[#d9b45b] shrink-0"
              aria-label="Favorito"
            />
          )}
          <h3 className="text-lg font-bold tracking-tight text-[#eef1f8] group-hover:text-[#d9b45b] transition-colors truncate">
            {camisa.nome}
          </h3>
        </div>
        {primaryMeta && (
          <p className="text-xs text-[#b8c2d9] tabular-nums truncate">{primaryMeta}</p>
        )}
        {secondaryMeta && <p className="text-xs text-[#93a0bd] truncate">{secondaryMeta}</p>}
        <p className="text-xs text-[#93a0bd] truncate">
          {[camisa.estado, camisa.rara ? 'Raro' : ''].filter(Boolean).join(' · ')}
        </p>
      </div>
    </a>
  );
}
