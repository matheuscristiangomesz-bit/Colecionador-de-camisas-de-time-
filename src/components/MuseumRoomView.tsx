import { ArrowLeft, ArrowRight, LayoutGrid, List, Plus, Search, Star, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatItemCountLabel, getMuseumRoom, MUSEUM_ROOMS } from '../lib/museum';
import {
  type AcervoItem,
  getItemBrand,
  getItemCompetition,
  getItemCondition,
  getItemDisplayYear,
  type ItemCategory,
} from '../types/acervo';
import { ItemCard } from './ItemCard';

interface MuseumRoomViewProps {
  categoria: ItemCategory;
  items: AcervoItem[];
  loading: boolean;
  viewMode: 'grid' | 'list';
  onViewModeChange: (next: 'grid' | 'list') => void;
  onOpenItem: (id: string) => void;
  onAddPiece: (categoria: ItemCategory) => void;
  onEnterRoom: (categoria: ItemCategory) => void;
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

export function MuseumRoomView({
  categoria,
  items,
  loading,
  viewMode,
  onViewModeChange,
  onOpenItem,
  onAddPiece,
  onEnterRoom,
}: MuseumRoomViewProps) {
  const [query, setQuery] = useState('');
  const [favOnly, setFavOnly] = useState(false);
  const [filterAno, setFilterAno] = useState('');
  const [filterMarca, setFilterMarca] = useState('');
  const [filterEstado, setFilterEstado] = useState('');
  const [filterCompeticao, setFilterCompeticao] = useState('');
  const [filterEstadio, setFilterEstadio] = useState('');
  const [filterPais, setFilterPais] = useState('');

  const room = getMuseumRoom(categoria);
  const roomIndex = MUSEUM_ROOMS.findIndex((r) => r.categoria === categoria);
  const prevRoom = MUSEUM_ROOMS[(roomIndex - 1 + MUSEUM_ROOMS.length) % MUSEUM_ROOMS.length];
  const nextRoom = MUSEUM_ROOMS[(roomIndex + 1) % MUSEUM_ROOMS.length];

  const roomItems = useMemo(
    () =>
      items
        .filter((i) => i.categoria === categoria)
        .sort((a, b) => (b.criado || 0) - (a.criado || 0)),
    [items, categoria],
  );

  const options = useMemo(() => {
    const collect = (fn: (i: AcervoItem) => string) =>
      Array.from(new Set(roomItems.map(fn).map((s) => s.trim()).filter(Boolean))).sort((a, b) =>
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
  }, [roomItems]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return roomItems.filter((item) => {
      if (favOnly && !item.fav) return false;
      if (q && !getSearchableText(item).includes(q)) return false;
      if (filterAno && getItemDisplayYear(item) !== filterAno) return false;
      if (filterMarca && getItemBrand(item) !== filterMarca) return false;
      if (filterEstado && getItemCondition(item) !== filterEstado) return false;
      if (filterCompeticao && getItemCompetition(item) !== filterCompeticao) return false;
      if (filterEstadio && (item.categoria !== 'jogo' || item.estadioNome !== filterEstadio)) {
        return false;
      }
      if (filterPais && (item.categoria !== 'estadio' || item.pais !== filterPais)) {
        return false;
      }
      return true;
    });
  }, [
    roomItems,
    query,
    favOnly,
    filterAno,
    filterMarca,
    filterEstado,
    filterCompeticao,
    filterEstadio,
    filterPais,
  ]);

  const hasActiveFilters =
    Boolean(query) ||
    favOnly ||
    Boolean(filterAno) ||
    Boolean(filterMarca) ||
    Boolean(filterEstado) ||
    Boolean(filterCompeticao) ||
    Boolean(filterEstadio) ||
    Boolean(filterPais);

  const clearFilters = () => {
    setQuery('');
    setFavOnly(false);
    setFilterAno('');
    setFilterMarca('');
    setFilterEstado('');
    setFilterCompeticao('');
    setFilterEstadio('');
    setFilterPais('');
  };

  return (
    <div key={categoria} className="animate-museum-enter space-y-8">
      {/* Room Entrance Plaque Header */}
      <section className="relative overflow-hidden rounded-xl border border-[#d4af55]/35 bg-[#0b1222] px-5 sm:px-8 py-8 text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-44"
          style={{
            background: `radial-gradient(ellipse 65% 90% at 50% 0%, ${room.accentGlow}, transparent 74%)`,
          }}
        />
        <div className="relative z-10 max-w-2xl mx-auto space-y-3">
          <div className="flex items-center justify-center gap-2 text-[11px] font-medium tracking-[0.24em] uppercase text-[#d4af55]">
            <span>{room.roman}</span>
            <span aria-hidden="true">·</span>
            <span>{room.wing}</span>
          </div>

          <h1 className="font-museum text-4xl sm:text-5xl font-semibold text-[#f2eee4] leading-tight">
            {room.salaTitle}
          </h1>

          <p className="text-sm sm:text-base text-[#c8c3b6] leading-relaxed">
            {room.description}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <span className="text-xs font-medium text-[#d4af55] tabular-nums">
              {formatItemCountLabel(roomItems.length)} · {room.frameHint}
            </span>
            <button
              type="button"
              onClick={() => onAddPiece(categoria)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md bg-[#d4af55] text-[#140f06] hover:bg-[#e5c676] transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Adicionar peça</span>
            </button>
          </div>
        </div>
      </section>

      {/* Subtle room search & filters */}
      {roomItems.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search
                className="w-4 h-4 text-[#9d9a92] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Pesquisar em ${room.plaqueTitle}…`}
                aria-label={`Pesquisar em ${room.plaqueTitle}`}
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#0e1627] border border-[#26344f] rounded-md text-[#f2eee4] placeholder:text-[#9d9a92]/75 focus:border-[#d4af55] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFavOnly((prev) => !prev)}
                aria-pressed={favOnly}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
                  favOnly
                    ? 'bg-[#d4af55]/15 border-[#d4af55] text-[#e5c676]'
                    : 'bg-[#0e1627] border-[#26344f] text-[#c8c3b6] hover:border-[#d4af55]'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${favOnly ? 'fill-[#e5c676]' : ''}`} aria-hidden="true" />
                <span>Favoritos</span>
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-md border border-[#26344f] text-[#c8c3b6] hover:border-[#d4af55] cursor-pointer whitespace-nowrap min-h-[40px]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Limpar</span>
                </button>
              )}

              <div
                className="inline-flex items-center p-1 bg-[#0e1627] border border-[#26344f] rounded-md"
                role="group"
                aria-label="Modo de exposição"
              >
                <button
                  type="button"
                  onClick={() => onViewModeChange('grid')}
                  aria-pressed={viewMode === 'grid'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === 'grid'
                      ? 'bg-[#d4af55] text-[#140f06]'
                      : 'text-[#9d9a92] hover:text-[#f2eee4]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Vitrine</span>
                </button>
                <button
                  type="button"
                  onClick={() => onViewModeChange('list')}
                  aria-pressed={viewMode === 'list'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === 'list'
                      ? 'bg-[#d4af55] text-[#140f06]'
                      : 'text-[#9d9a92] hover:text-[#f2eee4]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Catálogo</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-2.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {options.ano.length > 0 && (
              <select
                aria-label="Ano ou temporada"
                value={filterAno}
                onChange={(e) => setFilterAno(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#0e1627] border border-[#26344f] rounded-md text-[#f2eee4] focus:border-[#d4af55] focus:outline-none"
              >
                <option value="">Ano / temporada: todos</option>
                {options.ano.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            )}
            {options.marca.length > 0 && (
              <select
                aria-label="Marca ou editora"
                value={filterMarca}
                onChange={(e) => setFilterMarca(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#0e1627] border border-[#26344f] rounded-md text-[#f2eee4] focus:border-[#d4af55] focus:outline-none"
              >
                <option value="">Marca / editora: todas</option>
                {options.marca.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            )}
            {options.estado.length > 0 && (
              <select
                aria-label="Conservação"
                value={filterEstado}
                onChange={(e) => setFilterEstado(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#0e1627] border border-[#26344f] rounded-md text-[#f2eee4] focus:border-[#d4af55] focus:outline-none"
              >
                <option value="">Conservação: todas</option>
                {options.estado.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            )}
            {options.competicao.length > 0 && (
              <select
                aria-label="Competição"
                value={filterCompeticao}
                onChange={(e) => setFilterCompeticao(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#0e1627] border border-[#26344f] rounded-md text-[#f2eee4] focus:border-[#d4af55] focus:outline-none"
              >
                <option value="">Competição: todas</option>
                {options.competicao.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            )}
            {options.estadio.length > 0 && (
              <select
                aria-label="Estádio"
                value={filterEstadio}
                onChange={(e) => setFilterEstadio(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#0e1627] border border-[#26344f] rounded-md text-[#f2eee4] focus:border-[#d4af55] focus:outline-none"
              >
                <option value="">Estádio: todos</option>
                {options.estadio.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            )}
            {options.pais.length > 0 && (
              <select
                aria-label="País"
                value={filterPais}
                onChange={(e) => setFilterPais(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#0e1627] border border-[#26344f] rounded-md text-[#f2eee4] focus:border-[#d4af55] focus:outline-none"
              >
                <option value="">País: todos</option>
                {options.pais.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

      {/* Gallery wall / Vitrines */}
      {loading ? (
        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-lg border border-[#26344f] bg-[#0e1627] aspect-[4/6] animate-pulse"
            />
          ))}
        </div>
      ) : roomItems.length === 0 ? (
        <div className="rounded-xl border border-[#d4af55]/25 bg-[#0b1222] p-10 text-center space-y-4">
          <h2 className="font-museum text-3xl font-semibold text-[#f2eee4]">
            Esta sala aguarda sua primeira peça
          </h2>
          <p className="text-sm text-[#9d9a92] max-w-md mx-auto">
            {categoria === 'estadio'
              ? 'Cadastre um estádio aqui ou registre um jogo com o nome do estádio para que ele seja criado e ligado automaticamente.'
              : 'Adicione um item para vê-lo exposto com moldura, iluminação focada e plaquinha dourada.'}
          </p>
          <button
            type="button"
            onClick={() => onAddPiece(categoria)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#d4af55] text-[#140f06] font-semibold text-sm rounded-md hover:bg-[#e5c676] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Adicionar primeira peça</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-[#26344f] bg-[#0b1222] p-8 text-center space-y-3">
          <p className="text-[#c8c3b6]">Nenhuma peça encontrada com esses filtros.</p>
          <button
            type="button"
            onClick={clearFilters}
            className="px-4 py-2 text-sm font-semibold rounded-md border border-[#d4af55]/45 text-[#e5c676] hover:border-[#e5c676] transition-colors cursor-pointer"
          >
            Limpar filtros
          </button>
        </div>
      ) : viewMode === 'list' ? (
        <div className="flex flex-col gap-3.5">
          {filtered.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              allItems={items}
              viewMode="list"
              onOpen={onOpenItem}
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              allItems={items}
              viewMode="grid"
              onOpen={onOpenItem}
            />
          ))}
        </div>
      )}

      {/* Adjacent corridor links between rooms */}
      <nav
        aria-label="Salas vizinhas"
        className="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-[#d4af55]/20"
      >
        <button
          type="button"
          onClick={() => onEnterRoom(prevRoom.categoria)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#26344f] bg-[#0e1627] text-[#c8c3b6] hover:border-[#d4af55] hover:text-[#e5c676] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#d4af55]" aria-hidden="true" />
          <span className="truncate">{prevRoom.roman}: {prevRoom.plaqueTitle}</span>
        </button>
        <button
          type="button"
          onClick={() => onEnterRoom(nextRoom.categoria)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#26344f] bg-[#0e1627] text-[#c8c3b6] hover:border-[#d4af55] hover:text-[#e5c676] transition-colors cursor-pointer"
        >
          <span className="truncate">{nextRoom.roman}: {nextRoom.plaqueTitle}</span>
          <ArrowRight className="w-4 h-4 text-[#d4af55]" aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
