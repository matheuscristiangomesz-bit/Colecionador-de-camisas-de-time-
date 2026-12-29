import { LayoutGrid, List, Plus, Search, Star, X } from 'lucide-react';
import { useMemo } from 'react';
import {
  type AcervoFilters,
  type AcervoItem,
  CATEGORY_SHORT_LABELS,
  EMPTY_FILTERS,
  getItemBrand,
  getItemCompetition,
  getItemCondition,
  getItemDisplayYear,
  ITEM_CATEGORIES,
  type ItemCategory,
} from '../types/acervo';
import { ItemCard } from './ItemCard';

interface CollectionViewProps {
  items: AcervoItem[];
  loading: boolean;
  filters: AcervoFilters;
  viewMode: 'grid' | 'list';
  onFiltersChange: (next: AcervoFilters) => void;
  onViewModeChange: (next: 'grid' | 'list') => void;
  onNavigate: (hash: string) => void;
}

function getSearchableText(item: AcervoItem): string {
  switch (item.categoria) {
    case 'camisa':
      return `${item.nome} ${item.temporada} ${item.modelo} ${item.marca} ${item.jogador} ${item.numero} ${item.tamanho} ${item.estado} ${item.observacoes}`.toLowerCase();
    case 'card':
      return `${item.nome} ${item.time} ${item.colecao} ${item.ano} ${item.numero} ${item.marca} ${item.estado} ${item.observacoes}`.toLowerCase();
    case 'album':
      return `${item.nome} ${item.competicao} ${item.ano} ${item.editora} ${item.faltam} ${item.repetidas} ${item.observacoes}`.toLowerCase();
    case 'fotoJogador':
      return `${item.nome} ${item.time} ${item.data} ${item.local} ${item.historia}`.toLowerCase();
    case 'jogo':
      return `${item.times} ${item.placar} ${item.competicao} ${item.data} ${item.estadioNome} ${item.comQuemFui} ${item.lembrancas}`.toLowerCase();
    case 'estadio':
      return `${item.nome} ${item.cidade} ${item.pais} ${item.observacoes}`.toLowerCase();
  }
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
  const scopedItems = useMemo(
    () =>
      filters.categoria ? items.filter((i) => i.categoria === filters.categoria) : items,
    [items, filters.categoria],
  );

  const options = useMemo(() => {
    const collect = (fn: (i: AcervoItem) => string) =>
      Array.from(new Set(scopedItems.map(fn).map((s) => s.trim()).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b, 'pt-BR'),
      );

    return {
      ano: collect(getItemDisplayYear),
      marca: collect(getItemBrand),
      estado: collect(getItemCondition),
      competicao: collect(getItemCompetition),
      estadio: collect((i) => (i.categoria === 'jogo' ? i.estadioNome : '')),
      pais: collect((i) => (i.categoria === 'estadio' ? i.pais : '')),
    };
  }, [scopedItems]);

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return [...scopedItems]
      .sort((a, b) => (b.criado || 0) - (a.criado || 0))
      .filter((item) => {
        if (filters.favOnly && !item.fav) return false;
        if (q && !getSearchableText(item).includes(q)) return false;
        if (filters.ano && getItemDisplayYear(item) !== filters.ano) return false;
        if (filters.marca && getItemBrand(item) !== filters.marca) return false;
        if (filters.estado && getItemCondition(item) !== filters.estado) return false;
        if (filters.competicao && getItemCompetition(item) !== filters.competicao) return false;
        if (filters.estadio && (item.categoria !== 'jogo' || item.estadioNome !== filters.estadio)) {
          return false;
        }
        if (filters.pais && (item.categoria !== 'estadio' || item.pais !== filters.pais)) {
          return false;
        }
        return true;
      });
  }, [scopedItems, filters]);

  const hasActiveFilters =
    Boolean(filters.q) ||
    Boolean(filters.categoria) ||
    filters.favOnly ||
    Boolean(filters.ano) ||
    Boolean(filters.marca) ||
    Boolean(filters.estado) ||
    Boolean(filters.competicao) ||
    Boolean(filters.estadio) ||
    Boolean(filters.pais);

  const dropdownDefs: Array<{
    key: 'ano' | 'marca' | 'estado' | 'competicao' | 'estadio' | 'pais';
    label: string;
  }> = [
    { key: 'ano', label: 'Ano / temporada' },
    { key: 'marca', label: 'Marca / editora' },
    { key: 'estado', label: 'Conservação' },
    { key: 'competicao', label: 'Competição' },
    { key: 'estadio', label: 'Estádio' },
    { key: 'pais', label: 'País' },
  ];

  const visibleDropdowns = dropdownDefs.filter(
    (d) => options[d.key].length > 0 || Boolean(filters[d.key]),
  );

  const handleCategorySelect = (cat: '' | ItemCategory) => {
    onFiltersChange({
      ...EMPTY_FILTERS,
      q: filters.q,
      favOnly: filters.favOnly,
      categoria: cat,
    });
  };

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
              <span>Limpar</span>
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

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoria">
        <button
          type="button"
          onClick={() => handleCategorySelect('')}
          aria-pressed={filters.categoria === ''}
          className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
            filters.categoria === ''
              ? 'bg-[#d9b45b] border-[#d9b45b] text-[#08101f]'
              : 'bg-[#101b31] border-[#233252] text-[#b8c2d9] hover:border-[#d9b45b] hover:text-[#eef1f8]'
          }`}
        >
          Todos ({items.length})
        </button>
        {ITEM_CATEGORIES.map((cat) => {
          const count = items.filter((i) => i.categoria === cat).length;
          const active = filters.categoria === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategorySelect(cat)}
              aria-pressed={active}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                active
                  ? 'bg-[#d9b45b] border-[#d9b45b] text-[#08101f]'
                  : 'bg-[#101b31] border-[#233252] text-[#b8c2d9] hover:border-[#d9b45b] hover:text-[#eef1f8]'
              }`}
            >
              {CATEGORY_SHORT_LABELS[cat]} ({count})
            </button>
          );
        })}
      </div>

      {/* Search + favorite + dynamic dropdowns */}
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search
            className="w-4 h-4 text-[#93a0bd] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.q}
            onChange={(e) => onFiltersChange({ ...filters, q: e.target.value })}
            placeholder="Buscar time, jogador, álbum, estádio, jogo…"
            aria-label="Buscar"
            className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#101b31] border border-[#233252] rounded-md text-[#eef1f8] placeholder:text-[#93a0bd]/70 focus:border-[#d9b45b] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => onFiltersChange({ ...filters, favOnly: !filters.favOnly })}
          aria-pressed={filters.favOnly}
          className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
            filters.favOnly
              ? 'bg-[#d9b45b]/15 border-[#d9b45b] text-[#d9b45b]'
              : 'bg-[#101b31] border-[#233252] text-[#b8c2d9] hover:border-[#d9b45b] hover:text-[#eef1f8]'
          }`}
        >
          <Star
            className={`w-4 h-4 ${filters.favOnly ? 'fill-[#d9b45b]' : ''}`}
            aria-hidden="true"
          />
          <span>Apenas favoritos</span>
        </button>

        {visibleDropdowns.map((d) => (
          <select
            key={d.key}
            aria-label={d.label}
            value={filters[d.key]}
            onChange={(e) => onFiltersChange({ ...filters, [d.key]: e.target.value })}
            className="w-full px-3 py-2.5 text-sm bg-[#101b31] border border-[#233252] rounded-md text-[#eef1f8] focus:border-[#d9b45b] focus:outline-none"
          >
            <option value="">{d.label}: todos</option>
            {options[d.key].map((opt) => (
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
          {filtered.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              allItems={items}
              viewMode="list"
              onOpen={(id) => onNavigate(`item-${id}`)}
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              allItems={items}
              viewMode="grid"
              onOpen={(id) => onNavigate(`item-${id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
