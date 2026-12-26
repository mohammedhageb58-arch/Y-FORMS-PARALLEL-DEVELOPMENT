export interface S8BarDatum {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly maxValue?: number;
  readonly meta?: string;
  readonly tone?: 'navy' | 'ok' | 'warn' | 'err';
  readonly onClick?: () => void;
}

interface S8BarChartProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly data: readonly S8BarDatum[];
  readonly emptyLabel: string;
}

const BAR_FILL: Record<NonNullable<S8BarDatum['tone']>, string> = {
  navy: 'bg-[#0A1E46]',
  ok: 'bg-emerald-600',
  warn: 'bg-amber-600',
  err: 'bg-[#D71920]',
};

export function S8BarChart({ title, subtitle, data, emptyLabel }: S8BarChartProps) {
  const max = Math.max(
    1,
    ...data.map((d) => (d.maxValue && d.maxValue > 0 ? d.maxValue : d.value)),
  );

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {subtitle ? <span className="text-xs text-slate-500">{subtitle}</span> : null}
      </div>

      {data.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-500">{emptyLabel}</p>
      ) : (
        <div className="mt-4 space-y-3">
          {data.map((d) => {
            const denom = d.maxValue && d.maxValue > 0 ? d.maxValue : max;
            const pct = Math.min(100, Math.max(0, Math.round((d.value / denom) * 100)));
            const interactive = Boolean(d.onClick);
            return (
              <div
                key={d.id}
                onClick={d.onClick}
                role={interactive ? 'button' : undefined}
                tabIndex={interactive ? 0 : undefined}
                onKeyDown={
                  interactive
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          d.onClick?.();
                        }
                      }
                    : undefined
                }
                className={`rounded-lg px-2 py-1.5 transition-colors ${
                  interactive
                    ? 'cursor-pointer hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#0A1E46]'
                    : ''
                }`}
              >
                <div className="flex items-baseline justify-between gap-3 text-xs">
                  <span className="font-medium text-slate-800">{d.label}</span>
                  <span className="font-mono-num text-slate-700">
                    {d.value}
                    {d.meta ? <span className="ms-2 text-slate-400">· {d.meta}</span> : null}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${BAR_FILL[d.tone ?? 'navy']}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
