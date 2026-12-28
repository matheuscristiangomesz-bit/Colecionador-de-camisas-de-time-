import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { brl, formatMonthBR } from '../lib/format';
import { type Camisa, ITEM_KIND_LABELS, normalizeItemKind } from '../types/collection';

interface StatsViewProps {
  items: Camisa[];
}

function groupCount(items: Camisa[], key: 'col' | 'nome' | 'temporada' | 'pais' | 'marca') {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const label =
      key === 'col'
        ? ITEM_KIND_LABELS[normalizeItemKind(item.col)]
        : String(item[key] ?? '').trim() || '—';
    counts[label] = (counts[label] ?? 0) + 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

function computeEvolution(items: Camisa[]): Array<{ mes: string; label: string; valor: number }> {
  const months = Array.from(
    new Set(items.flatMap((x) => (x.hist ?? []).map((h) => h.d.slice(0, 7)))),
  )
    .filter((m) => /^\d{4}-\d{2}$/.test(m))
    .sort();

  return months.map((mes) => {
    const total = items.reduce((acc, x) => {
      const entries = (x.hist ?? []).filter((h) => h.d.slice(0, 7) <= mes);
      const last = entries[entries.length - 1];
      return acc + (last ? Number(last.v) || 0 : 0);
    }, 0);
    return { mes, label: formatMonthBR(mes), valor: total };
  });
}

function HorizontalBars({ rows }: { rows: Array<[string, number]> }) {
  if (rows.length === 0) {
    return <p className="text-sm text-[#93a0bd]">Sem dados ainda.</p>;
  }
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <div className="space-y-2.5">
      {rows.map(([label, count]) => (
        <div
          key={label}
          className="grid grid-cols-[minmax(90px,150px)_1fr_auto] items-center gap-3 text-sm"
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
  const totalPago = items.reduce((acc, i) => acc + (Number(i.pago) || 0), 0);
  const totalValor = items.reduce((acc, i) => acc + (Number(i.valor) || 0), 0);
  const diff = totalValor - totalPago;
  const evolucao = computeEvolution(items);

  const breakdowns: Array<{ key: 'col' | 'nome' | 'temporada' | 'pais' | 'marca'; title: string }> = [
    { key: 'col', title: 'Por tipo de item' },
    { key: 'nome', title: 'Por nome' },
    { key: 'temporada', title: 'Por ano ou temporada' },
    { key: 'pais', title: 'Por país' },
    { key: 'marca', title: 'Por fabricante' },
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-4xl font-bold tracking-tight text-[#eef1f8]">Estatísticas</h1>
        <p className="text-sm text-[#93a0bd]">
          Visão financeira e distribuição de todo o seu acervo cadastrado.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="bg-[#101b31] border border-[#233252] rounded-xl p-5">
          <span className="text-xs font-medium text-[#93a0bd]">Total investido</span>
          <p
            className="font-display text-3xl font-bold text-[#eef1f8] tabular-nums mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {brl(totalPago)}
          </p>
        </div>

        <div className="bg-[#101b31] border border-[#233252] rounded-xl p-5">
          <span className="text-xs font-medium text-[#93a0bd]">Valor estimado</span>
          <p
            className="font-display text-3xl font-bold text-[#d9b45b] tabular-nums mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {brl(totalValor)}
          </p>
        </div>

        <div className="bg-[#101b31] border border-[#233252] rounded-xl p-5">
          <span className="text-xs font-medium text-[#93a0bd]">Valorização acumulada</span>
          <p
            className={`font-display text-3xl font-bold tabular-nums mt-1 ${
              diff >= 0 ? 'text-[#d9b45b]' : 'text-[#e7a6b2]'
            }`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {diff >= 0 ? '+' : ''}
            {brl(diff)}
          </p>
        </div>
      </div>

      <section className="bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-4">
        <h2 className="text-2xl font-bold text-[#eef1f8]">Evolução do valor estimado</h2>
        {evolucao.length === 0 ? (
          <p className="text-sm text-[#93a0bd]">Sem histórico de valor ainda.</p>
        ) : evolucao.length === 1 ? (
          <div className="grid grid-cols-[100px_1fr_auto] items-center gap-3 text-sm py-2">
            <span className="text-[#b8c2d9] tabular-nums">{evolucao[0].label}</span>
            <div className="h-3 bg-[#08101f] rounded-sm overflow-hidden">
              <div className="h-full w-full bg-[#d9b45b] rounded-sm" />
            </div>
            <span className="text-sm font-semibold text-[#d9b45b] tabular-nums">
              {brl(evolucao[0].valor)}
            </span>
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={evolucao} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d9b45b" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#d9b45b" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#233252" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#93a0bd"
                  fontSize={12}
                  tickLine={false}
                  axisLine={{ stroke: '#233252' }}
                />
                <YAxis
                  stroke="#93a0bd"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `R$ ${Number(v).toLocaleString('pt-BR')}`}
                  width={90}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#08101f',
                    borderColor: '#233252',
                    borderRadius: '8px',
                    color: '#eef1f8',
                    fontSize: '13px',
                  }}
                  formatter={(value) => [brl(Number(value)), 'Valor estimado']}
                />
                <Area
                  type="monotone"
                  dataKey="valor"
                  stroke="#d9b45b"
                  strokeWidth={2.5}
                  fill="url(#goldFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        {breakdowns.map((b) => (
          <section
            key={b.key}
            className={`bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-4 ${
              b.key === 'col' ? 'md:col-span-2' : ''
            }`}
          >
            <h2 className="text-2xl font-bold text-[#eef1f8]">{b.title}</h2>
            <HorizontalBars rows={groupCount(items, b.key)} />
          </section>
        ))}
      </div>
    </div>
  );
}
