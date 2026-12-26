import type { ReactNode } from 'react';

export interface S8KpiItem {
  readonly id: string;
  readonly label: string;
  readonly value: string | number | null;
  readonly detail: string;
  readonly tone?: 'neutral' | 'ok' | 'warn' | 'err';
  readonly unavailableText?: string;
  readonly onSelect?: () => void;
  readonly footerAction?: ReactNode;
}

interface S8KpiStripProps {
  readonly items: readonly S8KpiItem[];
  readonly compact?: boolean;
}

const TONE_CLASS: Record<NonNullable<S8KpiItem['tone']>, string> = {
  neutral: 'text-slate-900',
  ok: 'text-emerald-700',
  warn: 'text-amber-700',
  err: 'text-red-700',
};

export function S8KpiStrip({ items, compact = false }: S8KpiStripProps) {
  return (
    <div
      className={`grid gap-3 ${
        compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
      }`}
    >
      {items.map((item) => {
        const displayVal =
          item.value === null || item.value === undefined
            ? item.unavailableText ?? 'Data unavailable'
            : item.value;
        const valColor =
          item.value === null ? 'text-slate-400 text-lg' : TONE_CLASS[item.tone ?? 'neutral'];
        const interactiveProps = item.onSelect
          ? {
              role: 'button' as const,
              tabIndex: 0,
              onClick: item.onSelect,
              onKeyDown: (e: React.KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  item.onSelect?.();
                }
              },
            }
          : {};

        return (
          <div
            key={item.id}
            {...interactiveProps}
            className={`rounded-xl border border-slate-200 bg-white p-4 text-start transition-colors ${
              item.onSelect
                ? 'cursor-pointer hover:border-slate-300 hover:bg-slate-50/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A1E46]'
                : ''
            }`}
          >
            <p className="text-xs font-medium text-slate-500">{item.label}</p>
            <p className={`mt-2 text-2xl font-semibold tracking-tight font-mono-num ${valColor}`}>
              {displayVal}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">{item.detail}</p>
            {item.footerAction ? <div className="mt-2">{item.footerAction}</div> : null}
          </div>
        );
      })}
    </div>
  );
}
