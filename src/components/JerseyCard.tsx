import { Star } from 'lucide-react';
import { safeImageSrc } from '../lib/format';
import type { Camisa } from '../types/collection';

export function JerseyPlaceholder({
  numero,
  className = '',
}: {
  numero?: string;
  className?: string;
}) {
  return (
    <div
      className={`bg-[#050a15] flex flex-col items-center justify-center text-[#93a0bd] select-none ${className}`}
    >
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
  const thumbSrc = safeImageSrc(camisa.thumb);
  const playerLine =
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
              alt={`Camisa ${camisa.nome} ${camisa.temporada}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain bg-[#050a15]"
            />
          ) : (
            <JerseyPlaceholder numero={camisa.numero} className="w-full h-full" />
          )}
        </div>
        <div className="flex-1 min-w-0 p-4 flex flex-col justify-center gap-1">
          <div className="flex items-center gap-2 min-w-0">
            {camisa.fav && (
              <Star
                className="w-4 h-4 text-[#d9b45b] fill-[#d9b45b] shrink-0"
                aria-label="Favorita"
              />
            )}
            <h3 className="text-xl font-bold tracking-tight text-[#eef1f8] group-hover:text-[#d9b45b] transition-colors truncate">
              {camisa.nome}
            </h3>
          </div>
          <p className="text-sm text-[#b8c2d9] tabular-nums truncate">
            {camisa.temporada} · {camisa.uniforme} · {camisa.marca}
          </p>
          <p className="text-xs text-[#93a0bd] truncate">
            {[playerLine, camisa.estado, camisa.rara ? 'Rara' : ''].filter(Boolean).join(' · ')}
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
            alt={`Camisa ${camisa.nome} ${camisa.temporada}`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain bg-[#050a15] transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <JerseyPlaceholder numero={camisa.numero} className="w-full h-full" />
        )}
      </div>
      <div className="p-3.5 flex flex-col gap-1">
        <div className="flex items-center gap-1.5 min-w-0">
          {camisa.fav && (
            <Star
              className="w-3.5 h-3.5 text-[#d9b45b] fill-[#d9b45b] shrink-0"
              aria-label="Favorita"
            />
          )}
          <h3 className="text-lg font-bold tracking-tight text-[#eef1f8] group-hover:text-[#d9b45b] transition-colors truncate">
            {camisa.nome}
          </h3>
        </div>
        <p className="text-xs text-[#b8c2d9] tabular-nums truncate">
          {camisa.temporada} · {camisa.uniforme} · {camisa.marca}
        </p>
        {playerLine && (
          <p className="text-xs text-[#93a0bd] truncate">{playerLine}</p>
        )}
        <p className="text-xs text-[#93a0bd] truncate">
          {camisa.estado}
          {camisa.rara ? ' · Rara' : ''}
        </p>
      </div>
    </a>
  );
}
