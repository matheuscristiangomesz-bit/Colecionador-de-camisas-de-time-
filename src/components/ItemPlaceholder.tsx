import type { ItemCategory } from '../types/acervo';

interface ItemPlaceholderProps {
  categoria: ItemCategory;
  numero?: string;
  className?: string;
}

export function ItemPlaceholder({
  categoria,
  numero,
  className = '',
}: ItemPlaceholderProps) {
  return (
    <div
      className={`bg-[#050a15] flex flex-col items-center justify-center text-[#93a0bd] select-none ${className}`}
    >
      {categoria === 'camisa' && (
        <svg viewBox="0 0 120 130" className="w-16 h-16 opacity-65" fill="none" aria-hidden="true">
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
              fillOpacity="0.85"
              fontFamily="Barlow Condensed, Impact, sans-serif"
              fontWeight="700"
              fontSize="28"
            >
              {numero.slice(0, 3)}
            </text>
          ) : null}
        </svg>
      )}

      {categoria === 'card' && (
        <svg viewBox="0 0 120 140" className="w-16 h-16 opacity-65" fill="none" aria-hidden="true">
          <rect x="24" y="14" width="72" height="112" rx="7" fill="#101b31" stroke="#2f436b" strokeWidth="2.5" />
          <rect x="32" y="22" width="56" height="68" rx="3" fill="#08101f" stroke="#d9b45b" strokeOpacity="0.55" strokeWidth="1.5" />
          <polygon points="60,42 64,53 76,53 66,60 70,72 60,65 50,72 54,60 44,53 56,53" fill="none" stroke="#d9b45b" strokeOpacity="0.7" strokeWidth="2" strokeLinejoin="round" />
          <line x1="36" y1="102" x2="84" y2="102" stroke="#2f436b" strokeWidth="3" strokeLinecap="round" />
          <line x1="42" y1="112" x2="78" y2="112" stroke="#2f436b" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}

      {categoria === 'album' && (
        <svg viewBox="0 0 120 130" className="w-16 h-16 opacity-65" fill="none" aria-hidden="true">
          <rect x="22" y="14" width="76" height="102" rx="4" fill="#101b31" stroke="#2f436b" strokeWidth="2.5" />
          <line x1="34" y1="14" x2="34" y2="116" stroke="#d9b45b" strokeOpacity="0.55" strokeWidth="2" />
          <rect x="44" y="30" width="20" height="26" rx="2" fill="#08101f" stroke="#d9b45b" strokeOpacity="0.6" strokeWidth="1.5" />
          <rect x="70" y="30" width="18" height="26" rx="2" fill="#08101f" stroke="#2f436b" strokeWidth="1.5" />
          <rect x="44" y="64" width="20" height="26" rx="2" fill="#08101f" stroke="#2f436b" strokeWidth="1.5" />
          <rect x="70" y="64" width="18" height="26" rx="2" fill="#08101f" stroke="#d9b45b" strokeOpacity="0.6" strokeWidth="1.5" />
        </svg>
      )}

      {categoria === 'fotoJogador' && (
        <svg viewBox="0 0 120 120" className="w-16 h-16 opacity-65" fill="none" aria-hidden="true">
          <rect x="14" y="24" width="92" height="72" rx="6" fill="#101b31" stroke="#2f436b" strokeWidth="2.5" />
          <circle cx="48" cy="52" r="10" stroke="#d9b45b" strokeOpacity="0.7" strokeWidth="2" fill="#08101f" />
          <circle cx="72" cy="52" r="10" stroke="#2f436b" strokeWidth="2" fill="#08101f" />
          <path d="M30 84 C32 68 62 68 64 84" stroke="#d9b45b" strokeOpacity="0.7" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M56 84 C58 68 88 68 90 84" stroke="#2f436b" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      )}

      {categoria === 'jogo' && (
        <svg viewBox="0 0 140 100" className="w-20 h-16 opacity-65" fill="none" aria-hidden="true">
          <path d="M16 26 H124 V42 A8 8 0 0 0 124 58 V74 H16 V58 A8 8 0 0 0 16 42 Z" fill="#101b31" stroke="#2f436b" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="94" y1="26" x2="94" y2="74" stroke="#d9b45b" strokeOpacity="0.55" strokeWidth="2" strokeDasharray="4 4" />
          <line x1="30" y1="44" x2="78" y2="44" stroke="#d9b45b" strokeOpacity="0.75" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="30" y1="58" x2="64" y2="58" stroke="#2f436b" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )}

      {categoria === 'estadio' && (
        <svg viewBox="0 0 140 100" className="w-20 h-16 opacity-65" fill="none" aria-hidden="true">
          <ellipse cx="70" cy="52" rx="52" ry="28" fill="#101b31" stroke="#2f436b" strokeWidth="2.5" />
          <ellipse cx="70" cy="50" rx="34" ry="15" fill="#08101f" stroke="#d9b45b" strokeOpacity="0.65" strokeWidth="2" />
          <line x1="70" y1="35" x2="70" y2="65" stroke="#d9b45b" strokeOpacity="0.4" strokeWidth="1.5" />
          <circle cx="70" cy="50" r="5" stroke="#d9b45b" strokeOpacity="0.45" strokeWidth="1.5" />
        </svg>
      )}

      <span className="text-[11px] text-[#c8c3b6]/70 mt-1.5 tracking-[0.06em]">Sem foto</span>
    </div>
  );
}
