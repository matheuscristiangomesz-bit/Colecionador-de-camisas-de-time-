import { ArrowRight, Plus } from 'lucide-react';
import {
  type AcervoItem,
  CATEGORY_SHORT_LABELS,
  type CollectorProfile,
  getItemDisplayTitle,
  ITEM_CATEGORIES,
  type ItemCategory,
} from '../types/acervo';
import { ItemCard } from './ItemCard';

interface DashboardViewProps {
  profile: CollectorProfile;
  items: AcervoItem[];
  loading: boolean;
  onNavigate: (hash: string) => void;
  onFilterCategory: (categoria: ItemCategory) => void;
}

export function DashboardView({
  profile,
  items,
  loading,
  onNavigate,
  onFilterCategory,
}: DashboardViewProps) {
  const recent = [...items].sort((a, b) => (b.criado || 0) - (a.criado || 0));
  const favorites = recent.filter((i) => i.fav);

  const metrics = ITEM_CATEGORIES.map((cat) => ({
    cat,
    label: CATEGORY_SHORT_LABELS[cat],
    value: items.filter((i) => i.categoria === cat).length,
  }));

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#eef1f8]">
          {profile.nome ? `Acervo de ${profile.nome}` : 'Meu Acervo'}
        </h1>
        <p className="text-[#93a0bd] text-base max-w-2xl leading-relaxed">
          {profile.bio ||
            'Camisas de futebol, cards esportivos, álbuns de figurinhas, fotos com jogadores, jogos e estádios visitados.'}
        </p>
      </div>

      {loading ? (
        <div className="grid gap-3.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-[#101b31] border border-[#233252] rounded-lg p-4 h-[88px] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-3.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {metrics.map((metric) => (
            <button
              key={metric.cat}
              type="button"
              onClick={() => onFilterCategory(metric.cat)}
              className="text-left bg-[#101b31] border border-[#233252] hover:border-[#d9b45b] rounded-lg p-4 flex flex-col justify-between gap-1.5 transition-colors cursor-pointer"
            >
              <span className="text-xs font-medium text-[#93a0bd] truncate">{metric.label}</span>
              <p
                className="font-display text-3xl font-bold text-[#d9b45b] tabular-nums leading-none"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {metric.value}
              </p>
            </button>
          ))}
        </div>
      )}

      {!loading && items.length === 0 ? (
        <div className="bg-[#101b31] border border-[#233252] rounded-xl p-6 sm:p-10 text-center space-y-5">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-bold text-[#eef1f8]">Seu acervo está vazio</h2>
            <p className="text-[#93a0bd] text-sm max-w-md mx-auto">
              Escolha uma categoria abaixo para cadastrar seu primeiro item. Tudo fica salvo neste
              navegador.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5 max-w-2xl mx-auto">
            {ITEM_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onNavigate(`nova-${cat}`)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-md bg-[#0c1528] border border-[#233252] text-[#eef1f8] hover:border-[#d9b45b] hover:text-[#d9b45b] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-[#d9b45b]" aria-hidden="true" />
                <span>{CATEGORY_SHORT_LABELS[cat]}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {!loading && items.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#233252] pt-5">
            <p className="text-sm text-[#93a0bd]">
              Último adicionado:{' '}
              <a
                href={`#item-${recent[0].id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`item-${recent[0].id}`);
                }}
                className="font-semibold text-[#eef1f8] hover:text-[#d9b45b] transition-colors"
              >
                {getItemDisplayTitle(recent[0])}
              </a>
            </p>
            <button
              type="button"
              onClick={() => onNavigate('colecao')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#d9b45b] hover:text-[#e6c675] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Ver coleção completa</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-[#eef1f8]">Últimos itens adicionados</h2>
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              {recent.slice(0, 8).map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  allItems={items}
                  onOpen={(id) => onNavigate(`item-${id}`)}
                />
              ))}
            </div>
          </section>

          {favorites.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-2xl font-bold text-[#eef1f8]">Favoritos</h2>
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                {favorites.slice(0, 4).map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    allItems={items}
                    onOpen={(id) => onNavigate(`item-${id}`)}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
