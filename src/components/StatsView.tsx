import {
  type AcervoItem,
  type AlbumItem,
  type CamisaItem,
  type CardItem,
  CATEGORY_LABELS,
  type EstadioItem,
  getAlbumProgress,
  ITEM_CATEGORIES,
  type JogoItem,
} from '../types/acervo';

interface StatsViewProps {
  items: AcervoItem[];
}

function countBy(values: string[]): Array<[string, number]> {
  const counts: Record<string, number> = {};
  for (const raw of values) {
    const label = raw.trim();
    if (!label) continue;
    counts[label] = (counts[label] ?? 0) + 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'));
}

function HorizontalBars({
  rows,
  emptyText = 'Sem dados cadastrados ainda.',
}: {
  rows: Array<[string, number]>;
  emptyText?: string;
}) {
  if (rows.length === 0) {
    return <p className="text-sm text-[#93a0bd]">{emptyText}</p>;
  }
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <div className="space-y-2.5">
      {rows.map(([label, count]) => (
        <div
          key={label}
          className="grid grid-cols-[minmax(90px,170px)_1fr_auto] items-center gap-3 text-sm"
        >
          <span className="text-[#b8c2d9] truncate" title={label}>
            {label}
          </span>
          <div className="h-2.5 bg-[#08101f] rounded-sm overflow-hidden">
            <div
              className="h-full bg-[#d9b45b] rounded-sm transition-transform duration-300 origin-left"
              style={{ width: `${(count / max) * 100}%` }}
            />
          </div>
          <span className="text-xs font-semibold text-[#eef1f8] tabular-nums w-8 text-right">
            {count}
          </span>
        </div>
      ))}
    </div>
  );
}

export function StatsView({ items }: StatsViewProps) {
  const camisas = items.filter((i): i is CamisaItem => i.categoria === 'camisa');
  const cards = items.filter((i): i is CardItem => i.categoria === 'card');
  const albums = items.filter((i): i is AlbumItem => i.categoria === 'album');
  const jogos = items.filter((i): i is JogoItem => i.categoria === 'jogo');
  const estadios = items.filter((i): i is EstadioItem => i.categoria === 'estadio');
  const favoritos = items.filter((i) => i.fav).length;

  const categoryRows: Array<[string, number]> = ITEM_CATEGORIES.map((cat) => [
    CATEGORY_LABELS[cat],
    items.filter((i) => i.categoria === cat).length,
  ]);

  const totalFigurinhas = albums.reduce((acc, a) => acc + (a.totalFigurinhas || 0), 0);
  const tenhoFigurinhas = albums.reduce((acc, a) => acc + (a.tenhoFigurinhas || 0), 0);
  const overallAlbumPct =
    totalFigurinhas > 0 ? Math.min(100, Math.round((tenhoFigurinhas / totalFigurinhas) * 100)) : 0;

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-4xl font-bold tracking-tight text-[#eef1f8]">Estatísticas</h1>
        <p className="text-sm text-[#93a0bd]">
          Resumo por categoria, progresso dos álbuns e distribuição do seu acervo.
        </p>
      </div>

      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3">
        <div className="bg-[#101b31] border border-[#233252] rounded-xl p-5">
          <span className="text-xs font-medium text-[#93a0bd]">Total de itens</span>
          <p
            className="font-display text-3xl font-bold text-[#d9b45b] tabular-nums mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {items.length}
          </p>
        </div>

        <div className="bg-[#101b31] border border-[#233252] rounded-xl p-5">
          <span className="text-xs font-medium text-[#93a0bd]">Favoritos</span>
          <p
            className="font-display text-3xl font-bold text-[#eef1f8] tabular-nums mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {favoritos}
          </p>
        </div>

        <div className="bg-[#101b31] border border-[#233252] rounded-xl p-5 col-span-2 sm:col-span-1">
          <span className="text-xs font-medium text-[#93a0bd]">Progresso geral dos álbuns</span>
          <p
            className="font-display text-3xl font-bold text-[#d9b45b] tabular-nums mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {totalFigurinhas > 0 ? `${overallAlbumPct}%` : '—'}
          </p>
        </div>
      </div>

      <section className="bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-4">
        <h2 className="text-2xl font-bold text-[#eef1f8]">Itens por categoria</h2>
        <HorizontalBars rows={categoryRows} />
      </section>

      {albums.length > 0 && (
        <section className="bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-4">
          <h2 className="text-2xl font-bold text-[#eef1f8]">Progresso dos álbuns</h2>
          <div className="space-y-4">
            {albums.map((album) => {
              const pct = getAlbumProgress(album);
              return (
                <div key={album.id} className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="font-semibold text-[#eef1f8] truncate">
                      {album.nome} {album.ano ? `(${album.ano})` : ''}
                    </span>
                    <span className="text-xs font-semibold text-[#d9b45b] tabular-nums">
                      {album.totalFigurinhas > 0
                        ? `${album.tenhoFigurinhas}/${album.totalFigurinhas} (${pct}%)`
                        : `${album.tenhoFigurinhas} figurinhas`}
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#08101f] rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-[#d9b45b] rounded-sm transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-4">
          <h2 className="text-2xl font-bold text-[#eef1f8]">Camisas por marca</h2>
          <HorizontalBars rows={countBy(camisas.map((c) => c.marca))} />
        </section>

        <section className="bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-4">
          <h2 className="text-2xl font-bold text-[#eef1f8]">Camisas por temporada</h2>
          <HorizontalBars rows={countBy(camisas.map((c) => c.temporada))} />
        </section>

        <section className="bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-4">
          <h2 className="text-2xl font-bold text-[#eef1f8]">Cards por fabricante</h2>
          <HorizontalBars rows={countBy(cards.map((c) => c.marca))} />
        </section>

        <section className="bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-4">
          <h2 className="text-2xl font-bold text-[#eef1f8]">Cards por coleção</h2>
          <HorizontalBars rows={countBy(cards.map((c) => c.colecao))} />
        </section>

        <section className="bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-4">
          <h2 className="text-2xl font-bold text-[#eef1f8]">Jogos por estádio</h2>
          <HorizontalBars rows={countBy(jogos.map((j) => j.estadioNome))} />
        </section>

        <section className="bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-4">
          <h2 className="text-2xl font-bold text-[#eef1f8]">Jogos por competição</h2>
          <HorizontalBars rows={countBy(jogos.map((j) => j.competicao))} />
        </section>

        <section className="bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-4 md:col-span-2">
          <h2 className="text-2xl font-bold text-[#eef1f8]">Estádios por país</h2>
          <HorizontalBars rows={countBy(estadios.map((e) => e.pais))} />
        </section>
      </div>
    </div>
  );
}
