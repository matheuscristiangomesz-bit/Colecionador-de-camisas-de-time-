interface ToastProps {
  message: string | null;
  tone?: 'default' | 'error' | 'success';
  onClose: () => void;
}

export function Toast({ message, tone = 'default', onClose }: ToastProps) {
  if (!message) return null;

  const toneClass =
    tone === 'error'
      ? 'bg-[#36161d] text-[#ffd7df] border-[#7a2e3e]'
      : tone === 'success'
        ? 'bg-[#101b31] text-[#eef1f8] border-[#d9b45b]'
        : 'bg-[#eef1f8] text-[#08101f] border-[#eef1f8]';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 -translate-x-1/2 bottom-[calc(20px+env(safe-area-inset-bottom,0px))] z-50 max-w-[92vw]"
    >
      <div
        className={`flex items-center gap-3 px-4 py-2.5 rounded-lg border shadow-xl text-sm font-medium ${toneClass}`}
      >
        <span>{message}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar aviso"
          className="opacity-70 hover:opacity-100 text-xs font-semibold cursor-pointer px-1"
        >
          OK
        </button>
      </div>
    </div>
  );
}
