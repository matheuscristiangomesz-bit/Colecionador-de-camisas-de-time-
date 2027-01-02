import { BarChart3, Compass, Layers, User, X } from 'lucide-react';
import { useEffect } from 'react';
import { formatItemCountLabel, MUSEUM_ROOMS } from '../lib/museum';
import type { AcervoItem, AppRoute, ItemCategory } from '../types/acervo';

interface MuseumMapModalProps {
  open: boolean;
  route: AppRoute;
  items: AcervoItem[];
  onClose: () => void;
  onGoLobby: () => void;
  onEnterRoom: (categoria: ItemCategory) => void;
  onNavigate: (hash: string) => void;
}

export function MuseumMapModal({
  open,
  route,
  items,
  onClose,
  onGoLobby,
  onEnterRoom,
  onNavigate,
}: MuseumMapModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeCategory: ItemCategory | null =
    route.view === 'sala' ? route.categoria : null;
  const inLobby = route.view === 'painel';

  const countFor = (cat: ItemCategory) => items.filter((i) => i.categoria === cat).length;

  const pickRoom = (cat: ItemCategory) => {
    onClose();
    onEnterRoom(cat);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mapa do museu"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#03060c]/85 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-museum-enter w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#d4af55]/45 bg-[#0b1222] shadow-[0_30px_80px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-8 pt-6 pb-4 border-b border-[#d4af55]/20">
          <div className="space-y-1">
            <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#d4af55]">
              Planta Interativa
            </p>
            <h2 className="font-museum text-3xl sm:text-4xl font-semibold text-[#f2eee4] leading-tight">
              Mapa do Museu
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar mapa do museu"
            className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#26344f] text-[#c8c3b6] hover:border-[#d4af55] hover:text-[#f2eee4] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Architectural Floorplan Layout */}
        <div className="p-5 sm:p-8 space-y-6">
          <div className="relative rounded-lg border border-[#d4af55]/25 bg-[#070c16] p-4 sm:p-6">
            {/* Subtle compass legend */}
            <div className="flex items-center justify-between gap-2 text-[11px] tracking-[0.18em] uppercase text-[#9d9a92] mb-5">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#d4af55]" aria-hidden="true" />
                <span>Alas do Acervo</span>
              </span>
              <span className="tabular-nums">{formatItemCountLabel(items.length)} no total</span>
            </div>

            {/* Desktop 3-column architectural plan / Mobile clean stack */}
            <div className="grid gap-4 md:grid-cols-[1fr_minmax(170px,220px)_1fr] items-stretch">
              {/* Left Wing: Ala Oeste (Salas V & VI) */}
              <div className="flex flex-col gap-3 order-2 md:order-1">
                <span className="text-[10px] tracking-[0.2em] uppercase text-[#9d9a92] text-center">
                  Ala Oeste
                </span>
                {MUSEUM_ROOMS.filter((r) => r.wing === 'Ala Oeste').map((room) => {
                  const active = activeCategory === room.categoria;
                  return (
                    <button
                      key={room.categoria}
                      type="button"
                      onClick={() => pickRoom(room.categoria)}
                      className={`text-left rounded-lg border p-4 transition-colors cursor-pointer min-h-[78px] ${
                        active
                          ? 'border-[#e5c676] bg-[#d4af55]/15'
                          : 'border-[#26344f] bg-[#0e1627] hover:border-[#d4af55]/75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] tracking-[0.16em] uppercase text-[#d4af55]">
                        <span>{room.roman}</span>
                        <span className="tabular-nums text-[#c8c3b6]">
                          {formatItemCountLabel(countFor(room.categoria))}
                        </span>
                      </div>
                      <p className="font-museum text-xl font-semibold text-[#f2eee4] mt-1 leading-snug">
                        {room.plaqueTitle}
                      </p>
                      {active && (
                        <span className="text-[11px] text-[#e5c676] mt-0.5 block">Você está aqui</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Center Rotunda: Saguão Principal */}
              <div className="flex flex-col justify-center order-1 md:order-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoLobby();
                  }}
                  className={`rounded-t-[999px] rounded-b-lg border-2 p-5 text-center transition-colors cursor-pointer min-h-[128px] md:min-h-[190px] flex flex-col items-center justify-center gap-1.5 ${
                    inLobby
                      ? 'border-[#e5c676] bg-[#d4af55]/15'
                      : 'border-[#d4af55]/55 bg-[#0e1627] hover:border-[#e5c676]'
                  }`}
                >
                  <span className="text-[10px] tracking-[0.24em] uppercase text-[#d4af55]">
                    Entrada Central
                  </span>
                  <span className="font-museum text-2xl sm:text-3xl font-bold text-[#f2eee4] leading-tight">
                    Saguão do Museu
                  </span>
                  <span className="text-xs text-[#c8c3b6]">
                    {inLobby ? 'Você está aqui' : 'Voltar ao início'}
                  </span>
                </button>
              </div>

              {/* Right Wing: Ala Leste (Salas I & II) */}
              <div className="flex flex-col gap-3 order-3">
                <span className="text-[10px] tracking-[0.2em] uppercase text-[#9d9a92] text-center">
                  Ala Leste
                </span>
                {MUSEUM_ROOMS.filter((r) => r.wing === 'Ala Leste').map((room) => {
                  const active = activeCategory === room.categoria;
                  return (
                    <button
                      key={room.categoria}
                      type="button"
                      onClick={() => pickRoom(room.categoria)}
                      className={`text-left rounded-lg border p-4 transition-colors cursor-pointer min-h-[78px] ${
                        active
                          ? 'border-[#e5c676] bg-[#d4af55]/15'
                          : 'border-[#26344f] bg-[#0e1627] hover:border-[#d4af55]/75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] tracking-[0.16em] uppercase text-[#d4af55]">
                        <span>{room.roman}</span>
                        <span className="tabular-nums text-[#c8c3b6]">
                          {formatItemCountLabel(countFor(room.categoria))}
                        </span>
                      </div>
                      <p className="font-museum text-xl font-semibold text-[#f2eee4] mt-1 leading-snug">
                        {room.plaqueTitle}
                      </p>
                      {active && (
                        <span className="text-[11px] text-[#e5c676] mt-0.5 block">Você está aqui</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Wing: Ala Sul (Salas III & IV) */}
            <div className="mt-5 pt-4 border-t border-[#d4af55]/20 space-y-3">
              <span className="block text-[10px] tracking-[0.2em] uppercase text-[#9d9a92] text-center">
                Ala Sul
              </span>
              <div className="grid gap-3 sm:grid-cols-2">
                {MUSEUM_ROOMS.filter((r) => r.wing === 'Ala Sul').map((room) => {
                  const active = activeCategory === room.categoria;
                  return (
                    <button
                      key={room.categoria}
                      type="button"
                      onClick={() => pickRoom(room.categoria)}
                      className={`text-left rounded-lg border p-4 transition-colors cursor-pointer min-h-[78px] ${
                        active
                          ? 'border-[#e5c676] bg-[#d4af55]/15'
                          : 'border-[#26344f] bg-[#0e1627] hover:border-[#d4af55]/75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] tracking-[0.16em] uppercase text-[#d4af55]">
                        <span>{room.roman}</span>
                        <span className="tabular-nums text-[#c8c3b6]">
                          {formatItemCountLabel(countFor(room.categoria))}
                        </span>
                      </div>
                      <p className="font-museum text-xl font-semibold text-[#f2eee4] mt-1 leading-snug">
                        {room.plaqueTitle}
                      </p>
                      {active && (
                        <span className="text-[11px] text-[#e5c676] mt-0.5 block">Você está aqui</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Secondary museum spaces */}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('colecao');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#26344f] bg-[#0e1627] text-[#f2eee4] hover:border-[#d4af55] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-4 h-4 text-[#d4af55]" aria-hidden="true" />
              <span>Todo o acervo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('estatisticas');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#26344f] bg-[#0e1627] text-[#f2eee4] hover:border-[#d4af55] transition-colors cursor-pointer whitespace-nowrap"
            >
              <BarChart3 className="w-4 h-4 text-[#d4af55]" aria-hidden="true" />
              <span>Estatísticas</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('perfil');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#26344f] bg-[#0e1627] text-[#f2eee4] hover:border-[#d4af55] transition-colors cursor-pointer whitespace-nowrap"
            >
              <User className="w-4 h-4 text-[#d4af55]" aria-hidden="true" />
              <span>Perfil e backup</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
