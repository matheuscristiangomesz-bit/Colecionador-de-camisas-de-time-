import { ArrowLeft, Map as MapIcon } from 'lucide-react';

interface MuseumNavBarProps {
  currentLabel?: string;
  onGoLobby: () => void;
  onOpenMap: () => void;
}

export function MuseumNavBar({ currentLabel, onGoLobby, onOpenMap }: MuseumNavBarProps) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#d4af55]/20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onGoLobby}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md border border-[#26344f] bg-[#0e1627] text-[#f2eee4] hover:border-[#d4af55] hover:text-[#e5c676] transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4 text-[#d4af55]" aria-hidden="true" />
          <span>Voltar ao saguão</span>
        </button>

        {currentLabel && (
          <span className="hidden sm:inline text-xs tracking-[0.14em] uppercase text-[#9d9a92] truncate">
            {currentLabel}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenMap}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md border border-[#d4af55]/45 bg-[#0e1627] text-[#e5c676] hover:border-[#e5c676] hover:bg-[#162239] transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
      >
        <MapIcon className="w-4 h-4" aria-hidden="true" />
        <span>Mapa do museu</span>
      </button>
    </div>
  );
}
