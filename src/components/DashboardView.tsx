import { ArrowRight, Plus } from 'lucide-react';
import { brl } from '../lib/format';
import {
  type Camisa,
  type CollectorProfile,
  ITEM_KIND_LABELS,
  ITEM_KINDS,
  normalizeItemKind,
} from '../types/collection';
import { JerseyCard } from './JerseyCard';

interface DashboardViewProps {
  profile: CollectorProfile | null;
  items: Camisa[];
  loading: boolean;
  onNavigate: (hash: string) => void;
}

export function DashboardView({ profile, items, loading, onNavigate }: DashboardViewProps) {
  const recent = [...items].sort((a, b) => (b.criado || 0) - (a.criado || 0));
  const raras = recent.filter((i) => i.rara);
  const totalValor = items.reduce((acc, i) => acc + (Number(i.valor) || 0), 0);

  const metrics: Array<{ label: string; value: string | number; isMoney?: boolean }> = [
    { label: 'Total de itens', value: items.length },
    ...ITEM_KINDS.map((kind) => ({
      label: ITEM_KIND_LABELS[kind],
      value: items.filter((i) => normalizeItemKind(i.col) === kind).length,
    })),
    { label: 'Raros', value: raras.length },
    { label: 'Valor estimado', value: brl(totalValor), isMoney: true },
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#eef1f8]">
          {profile?.nome ? `Acervo de ${profile.nome}` : 'Seu acervo'}
        </h1>
        {profile?.bio ? (
          <p className="text-[#93a0bd] text-base max-w-2xl leading-relaxed">{profile.bio}</p>
        ) : (
          <p className="text-[#93a0bd] text-base max-w-2xl leading-relaxed">
            Catálogo pessoal de camisas de futebol, cards esportivos e miniaturas de carros.
          </p>
        )}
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
            <div
              key={metric.label}
              className="bg-[#101b31] border border-[#233252] rounded-lg p-4 flex flex-col justify-between gap-1"
            >
              <span className="text-xs font-medium text-[#93a0bd]">{metric.label}</span>
              <p
                className={`font-display font-bold text-[#d9b45b] tabular-nums leading-none ${
                  metric.isMoney ? 'text-2xl' : 'text-3xl'
                }`}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {metric.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {!loading && items.length === 0 ? (
        <div className="bg-[#101b31] border border-[#233252] rounded-xl p-10 text-center space-y-4">
          <h2 className="text-2xl font-bold text-[#eef1f8]">Sua coleção está vazia</h2>
          <p className="text-[#93a0bd] text-sm max-w-md mx-auto">
            Comece cadastrando sua primeira camisa, card esportivo ou miniatura de carro.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('nova')}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#d9b45b] text-[#08101f] font-semibold text-sm rounded-md hover:bg-[#e6c675] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Cadastrar primeiro item</span>
          </button>
        </div>
      ) : null}

      {!loading && items.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#233252] pt-5">
            <p className="text-sm text-[#93a0bd]">
              Último adicionado:{' '}
              <a
                href={`#camisa-${recent[0].id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`camisa-${recent[0].id}`);
                }}
                className="font-semibold text-[#eef1f8] hover:text-[#d9b45b] transition-colors"
              >
                {recent[0].nome} {recent[0].temporada}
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
            <h2 className="text-2xl font-bold text-[#eef1f8]">Recém-cadastrados</h2>
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              {recent.slice(0, 4).map((camisa) => (
                <JerseyCard
                  key={camisa.id}
                  camisa={camisa}
                  onOpen={(id) => onNavigate(`camisa-${id}`)}
                />
              ))}
            </div>
          </section>

          {raras.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-2xl font-bold text-[#eef1f8]">Itens raros</h2>
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                {raras.map((camisa) => (
                  <JerseyCard
                    key={camisa.id}
                    camisa={camisa}
                    onOpen={(id) => onNavigate(`camisa-${id}`)}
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
