import { Loader2, ShieldCheck } from 'lucide-react';

interface AuthGateProps {
  signingIn: boolean;
  onSignIn: () => void;
}

export function AuthGate({ signingIn, onSignIn }: AuthGateProps) {
  return (
    <div className="min-h-screen bg-[#08101f] text-[#eef1f8] flex flex-col">
      <header className="border-b-2 border-[#d9b45b] px-5 md:px-8 h-16 flex items-center max-w-full">
        <span
          className="font-display text-2xl font-bold tracking-[0.04em] text-[#d9b45b] whitespace-nowrap"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          CAMISA COLLECTION
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-12">
        <div className="max-w-4xl w-full grid md:grid-cols-12 gap-10 items-center">
          <div className="md:col-span-7 space-y-5">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.05] text-[#eef1f8]">
              Seu acervo de camisas de futebol, organizado em um só lugar.
            </h1>
            <p className="text-[#93a0bd] text-base leading-relaxed max-w-xl">
              Cadastre mantos com fotos de frente, costas e detalhes, filtre por clube, seleção,
              temporada ou fabricante, acompanhe a evolução do valor estimado e exporte sua
              coleção em Excel, PDF ou backup JSON.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-md bg-[#d9b45b] text-[#08101f] font-semibold text-sm hover:bg-[#e6c675] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {signingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Conectando…</span>
                  </>
                ) : (
                  <span>Entrar com Google</span>
                )}
              </button>
            </div>
            <div className="pt-3 flex items-center gap-2 text-xs text-[#93a0bd]">
              <ShieldCheck className="w-4 h-4 text-[#d9b45b] shrink-0" aria-hidden="true" />
              <span>Acesso privado por conta. Suas fotos e anotações ficam salvas só para você.</span>
            </div>
          </div>

          <div className="md:col-span-5">
            <div className="bg-[#101b31] border border-[#233252] rounded-xl p-8 flex flex-col items-center text-center">
              <div className="w-44 aspect-[4/5] bg-[#050a15] border border-[#233252] rounded-lg flex items-center justify-center mb-5">
                <svg
                  viewBox="0 0 180 200"
                  className="w-32 h-36"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M54 32 L72 22 C80 34 100 34 108 22 L126 32 L162 56 L146 92 L128 80 L128 174 L52 174 L52 80 L34 92 L18 56 Z"
                    fill="#101b31"
                    stroke="#d9b45b"
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M72 22 C80 38 100 38 108 22"
                    stroke="#d9b45b"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <line x1="52" y1="108" x2="128" y2="108" stroke="#d9b45b" strokeWidth="2.5" strokeOpacity="0.45" />
                  <line x1="52" y1="126" x2="128" y2="126" stroke="#d9b45b" strokeWidth="2.5" strokeOpacity="0.25" />
                  <text
                    x="90"
                    y="92"
                    textAnchor="middle"
                    fill="#d9b45b"
                    fontFamily="Barlow Condensed, Impact, sans-serif"
                    fontWeight="700"
                    fontSize="44"
                  >
                    10
                  </text>
                </svg>
              </div>
              <p className="text-sm font-semibold text-[#eef1f8]">Catálogo pessoal na nuvem</p>
              <p className="text-xs text-[#93a0bd] mt-1">
                Clubes · Seleções · Raras · Estatísticas
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
