import { ArrowRight, Map as MapIcon, Sparkles } from 'lucide-react';
import { formatItemCountLabel, MUSEUM_ROOMS, type MuseumRoomMeta } from '../lib/museum';
import {
  type AcervoItem,
  type CollectorProfile,
  getItemDisplayTitle,
  type ItemCategory,
} from '../types/acervo';
import { ItemCard } from './ItemCard';

interface MuseumLobbyViewProps {
  profile: CollectorProfile;
  items: AcervoItem[];
  loading: boolean;
  enteringRoom: ItemCategory | null;
  reduceMotion: boolean;
  onEnterRoom: (categoria: ItemCategory) => void;
  onOpenItem: (id: string) => void;
  onOpenMap: () => void;
  onNavigate: (hash: string) => void;
  onToggleReduceMotion: () => void;
}

function DoorwayEmblem({ categoria }: { categoria: ItemCategory }) {
  const strokeMain = '#d4af55';
  const strokeSub = '#7b6738';
  switch (categoria) {
    case 'camisa':
      return (
        <svg viewBox="0 0 80 86" className="w-12 h-12 sm:w-14 sm:h-14" fill="none" aria-hidden="true">
          <path
            d="M24 16 L32 11 C36 17 44 17 48 11 L56 16 L71 27 L64 43 L56 38 L56 76 L24 76 L24 38 L16 43 L9 27 Z"
            fill="rgba(14, 22, 39, 0.72)"
            stroke={strokeMain}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <line x1="40" y1="22" x2="40" y2="70" stroke={strokeSub} strokeWidth="1" strokeDasharray="3 3" />
        </svg>
      );
    case 'card':
      return (
        <svg viewBox="0 0 80 86" className="w-12 h-12 sm:w-14 sm:h-14" fill="none" aria-hidden="true">
          <rect
            x="19"
            y="10"
            width="42"
            height="66"
            rx="4"
            fill="rgba(14, 22, 39, 0.72)"
            stroke={strokeMain}
            strokeWidth="1.6"
          />
          <rect
            x="25"
            y="16"
            width="30"
            height="38"
            rx="2"
            fill="rgba(7, 12, 22, 0.8)"
            stroke={strokeSub}
            strokeWidth="1.2"
          />
          <polygon
            points="40,26 42.6,33.2 50,33.2 44,37.8 46.2,45 40,40.4 33.8,45 36,37.8 30,33.2 37.4,33.2"
            stroke={strokeMain}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <line x1="27" y1="62" x2="53" y2="62" stroke={strokeSub} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'album':
      return (
        <svg viewBox="0 0 80 86" className="w-12 h-12 sm:w-14 sm:h-14" fill="none" aria-hidden="true">
          <rect
            x="16"
            y="11"
            width="48"
            height="64"
            rx="3"
            fill="rgba(14, 22, 39, 0.72)"
            stroke={strokeMain}
            strokeWidth="1.6"
          />
          <line x1="24" y1="11" x2="24" y2="75" stroke={strokeMain} strokeOpacity="0.6" strokeWidth="1.4" />
          <rect x="30" y="21" width="12" height="16" rx="1" stroke={strokeMain} strokeOpacity="0.7" strokeWidth="1.2" />
          <rect x="46" y="21" width="12" height="16" rx="1" stroke={strokeSub} strokeWidth="1.2" />
          <rect x="30" y="42" width="12" height="16" rx="1" stroke={strokeSub} strokeWidth="1.2" />
          <rect x="46" y="42" width="12" height="16" rx="1" stroke={strokeMain} strokeOpacity="0.7" strokeWidth="1.2" />
        </svg>
      );
    case 'fotoJogador':
      return (
        <svg viewBox="0 0 80 86" className="w-12 h-12 sm:w-14 sm:h-14" fill="none" aria-hidden="true">
          <rect
            x="10"
            y="18"
            width="60"
            height="48"
            rx="3"
            fill="rgba(14, 22, 39, 0.72)"
            stroke={strokeMain}
            strokeWidth="1.6"
          />
          <circle cx="32" cy="37" r="6.5" stroke={strokeMain} strokeWidth="1.4" />
          <circle cx="48" cy="37" r="6.5" stroke={strokeSub} strokeWidth="1.4" />
          <path d="M21 57 C23 47 41 47 43 57" stroke={strokeMain} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M38 57 C40 47 57 47 59 57" stroke={strokeSub} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'jogo':
      return (
        <svg viewBox="0 0 88 80" className="w-13 h-12 sm:w-15 sm:h-13" fill="none" aria-hidden="true">
          <path
            d="M11 22 H77 V34 A6 6 0 0 0 77 46 V58 H11 V46 A6 6 0 0 0 11 34 Z"
            fill="rgba(14, 22, 39, 0.72)"
            stroke={strokeMain}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <line x1="59" y1="22" x2="59" y2="58" stroke={strokeMain} strokeOpacity="0.6" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="21" y1="35" x2="49" y2="35" stroke={strokeMain} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="21" y1="45" x2="41" y2="45" stroke={strokeSub} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'estadio':
      return (
        <svg viewBox="0 0 88 80" className="w-13 h-12 sm:w-15 sm:h-13" fill="none" aria-hidden="true">
          <ellipse
            cx="44"
            cy="41"
            rx="33"
            ry="19"
            fill="rgba(14, 22, 39, 0.72)"
            stroke={strokeMain}
            strokeWidth="1.6"
          />
          <ellipse cx="44" cy="40" rx="22" ry="10.5" fill="rgba(7, 12, 22, 0.8)" stroke={strokeSub} strokeWidth="1.3" />
          <line x1="44" y1="29.5" x2="44" y2="50.5" stroke={strokeMain} strokeOpacity="0.55" strokeWidth="1.1" />
          <circle cx="44" cy="40" r="3.4" stroke={strokeMain} strokeOpacity="0.6" strokeWidth="1.1" />
        </svg>
      );
  }
}

function RoomDoorway({
  room,
  count,
  previewThumb,
  isEntering,
  onEnter,
}: {
  room: MuseumRoomMeta;
  count: number;
  previewThumb?: string;
  isEntering: boolean;
  onEnter: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onEnter}
      aria-label={`Entrar na ${room.salaTitle}, ${formatItemCountLabel(count)}`}
      className={`museum-doorway group text-left w-full rounded-t-[999px] rounded-b-lg border border-[#d4af55]/35 bg-[#0b1222] hover:border-[#e5c676]/85 focus-visible:border-[#e5c676] overflow-hidden cursor-pointer shadow-[0_18px_40px_rgba(0,0,0,0.55)] ${
        isEntering ? 'scale-[1.04] border-[#f0da9a]' : ''
      }`}
    >
      {/* Overhead wall sconce glow on hover / focus / tap */}
      <div
        aria-hidden="true"
        className="museum-doorway-light pointer-events-none absolute inset-x-0 top-0 h-44"
        style={{
          background: `radial-gradient(ellipse 75% 85% at 50% 0%, ${room.accentGlow}, transparent 75%)`,
        }}
      />

      {/* Recessed inner arch */}
      <div className="relative p-3 sm:p-4 pb-4 flex flex-col items-center">
        {/* Small brass ceiling sconce fixture */}
        <div
          aria-hidden="true"
          className="w-10 h-1 rounded-full bg-gradient-to-r from-[#8f6e27] via-[#f0da9a] to-[#8f6e27] opacity-75 group-hover:opacity-100 transition-opacity mb-2.5 shadow-[0_0_16px_rgba(229,198,118,0.45)]"
        />

        {/* Inner doorway portal */}
        <div className="relative w-full aspect-[4/4.2] rounded-t-[999px] rounded-b-sm border border-[#26344f] group-hover:border-[#d4af55]/55 bg-[#060b14] overflow-hidden flex flex-col items-center justify-center transition-colors">
          {previewThumb ? (
            <>
              <img
                src={previewThumb}
                alt=""
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-22 group-hover:opacity-38 transition-opacity duration-300 scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#060b14] via-[#060b14]/70 to-[#060b14]/45"
              />
            </>
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 65% 65% at 50% 55%, rgba(212, 175, 85, 0.08), transparent 72%)',
              }}
            />
          )}

          {/* Subtle double-door center molding lines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-[#d4af55]/12 group-hover:bg-[#d4af55]/25 transition-colors"
          />

          <div className="relative z-10 flex flex-col items-center gap-2.5 px-4 text-center">
            <span className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#c8c3b6]/80">
              {room.roman}
            </span>
            <DoorwayEmblem categoria={room.categoria} />
            <span className="text-xs text-[#9d9a92] group-hover:text-[#e5c676] transition-colors">
              {room.shortDesc}
            </span>
          </div>

          {/* Warm threshold light at bottom of the door */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 opacity-30 group-hover:opacity-80 transition-opacity"
            style={{
              background:
                'linear-gradient(to top, rgba(212, 175, 85, 0.22), transparent)',
            }}
          />
        </div>

        {/* Engraved brushed-gold plaque */}
        <div className="relative z-10 w-[94%] -mt-3 rounded-sm px-3 py-2.5 museum-plaque text-center">
          <div className="flex items-center justify-between gap-2 text-[9px] font-semibold tracking-[0.18em] uppercase opacity-75">
            <span>{room.wing}</span>
            <span className="tabular-nums">{formatItemCountLabel(count)}</span>
          </div>
          <h2 className="font-museum text-xl sm:text-[1.45rem] font-bold leading-tight tracking-[0.01em] text-[#140f06] mt-0.5 truncate">
            {room.plaqueTitle}
          </h2>
        </div>

        {/* Subtle entry cue */}
        <span className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#c8c3b6]/80 group-hover:text-[#e5c676] transition-colors">
          <span>Entrar na sala</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </button>
  );
}

export function MuseumLobbyView({
  profile,
  items,
  loading,
  enteringRoom,
  reduceMotion,
  onEnterRoom,
  onOpenItem,
  onOpenMap,
  onNavigate,
  onToggleReduceMotion,
}: MuseumLobbyViewProps) {
  const recent = [...items].sort((a, b) => (b.criado || 0) - (a.criado || 0));

  return (
    <div
      className={`space-y-12 ${
        enteringRoom ? 'animate-museum-exit pointer-events-none' : 'animate-museum-enter'
      }`}
    >
      {/* Grand Lobby Header */}
      <section className="text-center space-y-4 pt-2 sm:pt-4 pb-2 border-b border-[#d4af55]/20">
        <p className="text-xs font-medium tracking-[0.26em] uppercase text-[#d4af55]">
          Saguão Principal
        </p>

        <h1 className="font-museum text-4xl sm:text-6xl font-semibold tracking-[0.01em] text-[#f2eee4] leading-[1.08] max-w-3xl mx-auto">
          {profile.nome ? `Museu de ${profile.nome}` : 'Museu do Meu Acervo'}
        </h1>

        <p className="text-sm sm:text-base text-[#c8c3b6] max-w-xl mx-auto leading-relaxed">
          {profile.bio ||
            'Escolha uma porta abaixo para entrar nas salas da coleção, explorar peças emolduradas e reviver cada memória.'}
        </p>

        {/* Classical hairline ornament */}
        <div aria-hidden="true" className="flex items-center justify-center gap-3 pt-1">
          <span className="h-px w-12 sm:w-20 bg-gradient-to-r from-transparent to-[#d4af55]/60" />
          <span className="w-1.5 h-1.5 rotate-45 border border-[#d4af55]" />
          <span className="h-px w-12 sm:w-20 bg-gradient-to-l from-transparent to-[#d4af55]/60" />
        </div>

        {/* Lobby utility strip (single-line controls) */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2 pb-4 text-xs sm:text-sm">
          <span className="text-[#c8c3b6] tabular-nums">
            {loading
              ? 'Abrindo galerias…'
              : `${items.length} ${items.length === 1 ? 'peça exposta' : 'peças expostas'} · 6 salas`}
          </span>
          <span aria-hidden="true" className="text-[#d4af55]/45 hidden sm:inline">
            |
          </span>
          <button
            type="button"
            onClick={onOpenMap}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border border-[#d4af55]/40 bg-[#0e1627] text-[#e5c676] hover:border-[#e5c676] transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
          >
            <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mapa do museu</span>
          </button>
          <button
            type="button"
            onClick={onToggleReduceMotion}
            aria-pressed={reduceMotion}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
              reduceMotion
                ? 'border-[#d4af55] bg-[#d4af55]/15 text-[#f0da9a]'
                : 'border-[#26344f] bg-[#0e1627]/70 text-[#c8c3b6] hover:border-[#d4af55]/60 hover:text-[#f2eee4]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{reduceMotion ? 'Animações reduzidas' : 'Reduzir animações'}</span>
          </button>
        </div>
      </section>

      {/* Six Arched Room Doorways */}
      <section aria-label="Salas do museu" className="space-y-4">
        {loading ? (
          <div className="grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-t-[999px] rounded-b-lg border border-[#26344f] bg-[#0e1627] h-[360px] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:gap-7 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {MUSEUM_ROOMS.map((room) => {
              const roomItems = items.filter((i) => i.categoria === room.categoria);
              const previewThumb = roomItems.find((i) => i.thumb)?.thumb;
              return (
                <RoomDoorway
                  key={room.categoria}
                  room={room}
                  count={roomItems.length}
                  previewThumb={previewThumb}
                  isEntering={enteringRoom === room.categoria}
                  onEnter={() => onEnterRoom(room.categoria)}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Recent acquisitions gallery strip */}
      {!loading && recent.length > 0 && (
        <section className="space-y-6 border-t border-[#d4af55]/20 pt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#d4af55]">
                Recém-chegadas
              </p>
              <h2 className="font-museum text-3xl sm:text-4xl font-semibold text-[#f2eee4]">
                Últimas peças no acervo
              </h2>
              <p className="text-sm text-[#9d9a92]">
                Destaque mais recente:{' '}
                <a
                  href={`#item-${recent[0].id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenItem(recent[0].id);
                  }}
                  className="text-[#f2eee4] font-medium hover:text-[#e5c676] transition-colors"
                >
                  {getItemDisplayTitle(recent[0])}
                </a>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('colecao')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#e5c676] hover:text-[#f0da9a] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Explorar acervo completo</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {recent.slice(0, 4).map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                allItems={items}
                onOpen={onOpenItem}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
