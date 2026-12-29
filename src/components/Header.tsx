import { Menu, Plus, X } from 'lucide-react';
import { useState } from 'react';
import type { AppRoute } from '../types/acervo';

interface HeaderProps {
  route: AppRoute;
  onNavigate: (hash: string) => void;
}

const NAV_LINKS: Array<{ view: AppRoute['view']; label: string; hash: string }> = [
  { view: 'painel', label: 'Painel', hash: 'painel' },
  { view: 'colecao', label: 'Coleção', hash: 'colecao' },
  { view: 'estatisticas', label: 'Estatísticas', hash: 'estatisticas' },
  { view: 'perfil', label: 'Perfil', hash: 'perfil' },
];

export function Header({ route, onNavigate }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const isNavActive = (view: AppRoute['view']) => {
    if (view === 'colecao' && (route.view === 'item' || route.view === 'editar')) {
      return true;
    }
    return route.view === view;
  };

  const handleLinkClick = (hash: string) => {
    setMenuOpen(false);
    onNavigate(hash);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#08101f]/95 backdrop-blur-sm border-b-2 border-[#d9b45b]">
      <div className="max-w-[1180px] mx-auto px-4 sm:px-5 md:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#painel"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('painel');
          }}
          className="font-display text-2xl font-bold tracking-[0.04em] text-[#d9b45b] whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          MEU ACERVO
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-7 text-sm font-semibold"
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
                  active ? 'text-[#d9b45b]' : 'text-[#93a0bd] hover:text-[#eef1f8]'
                }`}
              >
                {link.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[2px] h-[2px] bg-[#d9b45b]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Primary action + mobile toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('nova')}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-sm font-semibold bg-[#d9b45b] text-[#08101f] rounded-md hover:bg-[#e6c675] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Cadastrar</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#233252] text-[#eef1f8] hover:border-[#d9b45b] transition-colors cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <nav
          aria-label="Navegação móvel"
          className="md:hidden border-t border-[#233252] bg-[#0c1528] px-4 py-3 flex flex-col gap-1"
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
                className={`py-2.5 px-3 rounded-md text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#162440] text-[#d9b45b]'
                    : 'text-[#b8c2d9] hover:bg-[#101b31] hover:text-[#eef1f8]'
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
