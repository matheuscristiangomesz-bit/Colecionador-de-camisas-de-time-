import { Menu, Plus, X } from 'lucide-react';
import { useState } from 'react';
import type { AppRoute } from '../types/acervo';

interface HeaderProps {
  route: AppRoute;
  onNavigate: (hash: string) => void;
}

const NAV_LINKS: Array<{ view: AppRoute['view']; label: string; hash: string }> = [
  { view: 'painel', label: 'Saguão', hash: 'painel' },
  { view: 'colecao', label: 'Acervo', hash: 'colecao' },
  { view: 'estatisticas', label: 'Estatísticas', hash: 'estatisticas' },
  { view: 'perfil', label: 'Perfil', hash: 'perfil' },
];

export function Header({ route, onNavigate }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const isNavActive = (view: AppRoute['view']) => {
    if (view === 'painel' && route.view === 'painel') return true;
    if (
      view === 'colecao' &&
      (route.view === 'sala' || route.view === 'item' || route.view === 'editar')
    ) {
      return true;
    }
    return route.view === view;
  };

  const handleLinkClick = (hash: string) => {
    setMenuOpen(false);
    onNavigate(hash);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#070c16]/95 backdrop-blur-sm border-b border-[#d4af55]/55">
      <div className="max-w-[1180px] mx-auto px-4 sm:px-5 md:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Classic museum wordmark */}
        <a
          href="#painel"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('painel');
          }}
          className="font-museum text-2xl sm:text-[1.75rem] font-semibold tracking-[0.06em] text-[#e5c676] whitespace-nowrap shrink-0"
        >
          MEU ACERVO
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_LINKS.map((link) => {
            const active = isNavActive(link.view);
            return (
              <a
                key={link.hash}
                href={`#${link.hash}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.hash);
                }}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-[#e5c676]' : 'text-[#c8c3b6]/80 hover:text-[#f2eee4]'
                }`}
              >
                {link.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[2px] h-[1.5px] bg-[#d4af55]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action + mobile toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('nova')}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-sm font-semibold bg-[#d4af55] text-[#140f06] rounded-md hover:bg-[#e5c676] transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Cadastrar</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#26344f] text-[#f2eee4] hover:border-[#d4af55] transition-colors cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <nav
          aria-label="Navegação móvel"
          className="md:hidden border-t border-[#d4af55]/25 bg-[#0b1222] px-4 py-3 flex flex-col gap-1"
        >
          {NAV_LINKS.map((link) => {
            const active = isNavActive(link.view);
            return (
              <a
                key={link.hash}
                href={`#${link.hash}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.hash);
                }}
                className={`py-2.5 px-3 rounded-md text-sm font-medium transition-colors whitespace-nowrap min-h-[44px] flex items-center ${
                  active
                    ? 'bg-[#162239] text-[#e5c676]'
                    : 'text-[#c8c3b6] hover:bg-[#0e1627] hover:text-[#f2eee4]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
