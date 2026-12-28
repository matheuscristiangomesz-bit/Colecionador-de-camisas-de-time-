import { LayoutGrid, List, Plus, Search, X } from 'lucide-react';
import { useMemo } from 'react';
import {
  type Camisa,
  type CollectionFilters,
  EMPTY_FILTERS,
  ITEM_KIND_LABELS,
  ITEM_KINDS,
  type ItemKind,
  normalizeItemKind,
} from '../types/collection';
import { JerseyCard } from './JerseyCard';

interface CollectionViewProps {
  items: Camisa[];
  loading: boolean;
  filters: CollectionFilters;
  viewMode: 'grid' | 'list';
  onFiltersChange: (next: CollectionFilters) => void;
  onViewModeChange: (next: 'grid' | 'list') => void;
  onNavigate: (hash: string) => void;
}

const FILTER_KEYS: Array<{
  key: keyof Omit<CollectionFilters, 'q' | 'marcada' | 'col'>;
  label: string;
}> = [
  { key: 'clube', label: 'Clube' },
  { key: 'selecao', label: 'Seleção' },
  { key: 'pais', label: 'País' },
  { key: 'temporada', label: 'Ano ou temporada' },
  { key: 'marca', label: 'Marca' },
  { key: 'uniforme', label: 'Uniforme ou série' },
  { key: 'estado', label: 'Conservação' },
];

function getFilterValue(
  item: Camisa,
  key: keyof Omit<CollectionFilters, 'q' | 'marcada' | 'col'>,
): string {
  if (key === 'clube') return item.categoria === 'Clube' ? item.nome : '';
  if (key === 'selecao') return item.categoria === 'Seleção' ? item.nome : '';
  return String(item[key] ?? '');
}

export function CollectionView({
  items,
  loading,
  filters,
  viewMode,
  onFiltersChange,
  onViewModeChange,
  onNavigate,
}: CollectionViewProps) {
  const optionsByKey = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const { key } of FILTER_KEYS) {
      map[key] = Array.from(
        new Set(items.map((x) => getFilterValue(x, key)).filter(Boolean)),
      ).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    }
    return map;
  }, [items]);

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return [...items]
      .sort((a, b) => (b.criado || 0) - (a.criado || 0))
      .filter((x) => {
        if (filters.col && normalizeItemKind(x.col) !== filters.col) return false;
        if (q) {
          const hay = `${x.nome} ${x.jogador} ${x.temporada} ${x.marca} ${x.pais} ${x.uniforme}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        for (const { key } of FILTER_KEYS) {
          if (filters[key] && getFilterValue(x, key) !== filters[key]) return false;
        }
        if (filters.marcada === 'fav' && !x.fav) return false;
        if (filters.marcada === 'rara' && !x.rara) return false;
        return true;
      });
  }, [items, filters]);

  const hasActiveFilters =
    Boolean(filters.q) ||
    Boolean(filters.col) ||
    Boolean(filters.marcada) ||
    FILTER_KEYS.some(({ key }) => Boolean(filters[key]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-4xl font-bold tracking-tight text-[#eef1f8]">Minha coleção</h1>
          <p className="text-sm text-[#93a0bd] tabular-nums">
            {loading
              ? 'Carregando itens…'
              : `${filtered.length} de ${items.length} ${items.length === 1 ? 'item exibido' : 'itens exibidos'}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => onFiltersChange(EMPTY_FILTERS)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-[#233252] text-[#b8c2d9] hover:border-[#d9b45b] hover:text-[#eef1f8] transition-colors cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Limpar filtros</span>
            </button>
          )}

          <div
            className="inline-flex items-center p-1 bg-[#101b31] border border-[#233252] rounded-md"
            role="group"
            aria-label="Modo de visualização"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'grid'
                  ? 'bg-[#d9b45b] text-[#08101f]'
                  : 'text-[#93a0bd] hover:text-[#eef1f8]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Grade</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'list'
                  ? 'bg-[#d9b45b] text-[#08101f]'
                  : 'text-[#93a0bd] hover:text-[#eef1f8]'
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lista</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-2">
          <Search
            className="w-4 h-4 text-[#93a0bd] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.q}
            onChange={(e) => onFiltersChange({ ...filters, q: e.target.value })}
            placeholder="Buscar nome, jogador, modelo ou ano"
            aria-label="Buscar"
            className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#101b31] border border-[#233252] rounded-md text-[#eef1f8] placeholder:text-[#93a0bd]/70 focus:border-[#d9b45b] focus:outline-none"
          />
        </div>

        <select
          aria-label="Tipo de item"
          value={filters.col}
          onChange={(e) =>
            onFiltersChange({ ...filters, col: e.target.value as '' | ItemKind })
          }
          className="w-full px-3 py-2.5 text-sm bg-[#101b31] border border-[#233252] rounded-md text-[#eef1f8] focus:border-[#d9b45b] focus:outline-none"
        >
          <option value="">Tipo de item: todos</option>
          {ITEM_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {ITEM_KIND_LABELS[kind]}
            </option>
          ))}
        </select>

        <select
          aria-label="Marcação"
          value={filters.marcada}
          onChange={(e) =>
            onFiltersChange({ ...filters, marcada: e.target.value as CollectionFilters['marcada'] })
          }
          className="w-full px-3 py-2.5 text-sm bg-[#101b31] border border-[#233252] rounded-md text-[#eef1f8] focus:border-[#d9b45b] focus:outline-none"
        >
          <option value="">Marcação: todas</option>
          <option value="fav">Favoritas</option>
          <option value="rara">Raras</option>
        </select>

        {FILTER_KEYS.map(({ key, label }) => (
          <select
            key={key}
            aria-label={label}
            value={filters[key]}
            onChange={(e) => onFiltersChange({ ...filters, [key]: e.target.value })}
            className="w-full px-3 py-2.5 text-sm bg-[#101b31] border border-[#233252] rounded-md text-[#eef1f8] focus:border-[#d9b45b] focus:outline-none"
          >
            <option value="">{label}: todos</option>
            {(optionsByKey[key] ?? []).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        ))}
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="bg-[#101b31] border border-[#233252] rounded-lg aspect-[4/6] animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-[#101b31] border border-[#233252] rounded-xl p-10 text-center space-y-4">
          <p className="text-[#eef1f8] font-semibold">Sua coleção está vazia.</p>
          <button
            type="button"
            onClick={() => onNavigate('nova')}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#d9b45b] text-[#08101f] font-semibold text-sm rounded-md hover:bg-[#e6c675] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Cadastrar primeiro item</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#101b31] border border-[#233252] rounded-xl p-8 text-center space-y-3">
          <p className="text-[#b8c2d9]">Nenhum item encontrado com esses filtros.</p>
          <button
            type="button"
            onClick={() => onFiltersChange(EMPTY_FILTERS)}
            className="px-4 py-2 text-sm font-semibold border border-[#233252] text-[#d9b45b] rounded-md hover:border-[#d9b45b] transition-colors cursor-pointer"
          >
            Limpar filtros
          </button>
        </div>
      ) : viewMode === 'list' ? (
        <div className="flex flex-col gap-3">
          {filtered.map((camisa) => (
            <JerseyCard
              key={camisa.id}
              camisa={camisa}
              viewMode="list"
              onOpen={(id) => onNavigate(`camisa-${id}`)}
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((camisa) => (
            <JerseyCard
              key={camisa.id}
              camisa={camisa}
              viewMode="grid"
              onOpen={(id) => onNavigate(`camisa-${id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
