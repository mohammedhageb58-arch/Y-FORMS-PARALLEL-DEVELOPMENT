import { useEffect, useState } from 'react';

export interface S8DrillDownField {
  readonly label: string;
  readonly value: string;
  readonly mono?: boolean;
  readonly tone?: 'neutral' | 'ok' | 'warn' | 'err';
}

export interface S8DrillDownSection {
  readonly heading: string;
  readonly fields: readonly S8DrillDownField[];
}

export interface S8DrillDownSummaryFilter {
  readonly id: string;
  readonly label: string;
  readonly count: number;
  readonly tone?: 'neutral' | 'ok' | 'warn' | 'err';
}

export interface S8DrillDownDetailCard {
  readonly id: string;
  readonly filterId: string;
  readonly title: string;
  readonly statusLabel: string;
  readonly statusTone?: 'neutral' | 'ok' | 'warn' | 'err';
  readonly meta?: readonly {
    readonly label: string;
    readonly value: string;
    readonly mono?: boolean;
  }[];
  readonly rows?: readonly S8DrillDownField[];
  readonly actionLabel?: string;
  readonly onAction?: () => void;
}

export interface S8DrillDownDisclosure {
  readonly heading: string;
  readonly sections: readonly S8DrillDownSection[];
  readonly defaultOpen?: boolean;
}

export interface S8DrillDownDetail {
  readonly title: string;
  readonly subtitle: string;
  readonly kicker?: string;
  readonly identityGrid?: readonly S8DrillDownField[];
  readonly fields?: readonly S8DrillDownField[];
  readonly sections?: readonly S8DrillDownSection[];
  readonly summaryFilters?: readonly S8DrillDownSummaryFilter[];
  readonly initialFilterId?: string;
  readonly detailCards?: readonly S8DrillDownDetailCard[];
  readonly cardsHeading?: string;
  readonly emptyCardsMessage?: string;
  readonly noticeCards?: readonly S8DrillDownDetailCard[];
  readonly noticesHeading?: string;
  readonly disclosure?: S8DrillDownDisclosure;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
}

interface S8DrillDownDrawerProps {
  readonly item: S8DrillDownDetail | null;
  readonly heading: string;
  readonly closeLabel: string;
  readonly backLabel?: string;
  readonly onClose: () => void;
}

const VALUE_TONE_CLASS: Record<NonNullable<S8DrillDownField['tone']>, string> = {
  neutral: 'text-slate-900',
  ok: 'text-emerald-700',
  warn: 'text-amber-700',
  err: 'text-[#D71920] font-semibold',
};

const FILTER_TONE_ACTIVE: Record<NonNullable<S8DrillDownSummaryFilter['tone']>, string> = {
  neutral: 'border-[#0A1E46] bg-[#0A1E46]/5 text-[#0A1E46]',
  ok: 'border-emerald-600 bg-emerald-50/70 text-emerald-900',
  warn: 'border-amber-600 bg-amber-50/70 text-amber-900',
  err: 'border-[#D71920] bg-red-50/70 text-[#D71920]',
};

export function S8DrillDownDrawer({
  item,
  heading,
  closeLabel,
  backLabel,
  onClose,
}: S8DrillDownDrawerProps) {
  const [activeFilterId, setActiveFilterId] = useState<string>('ALL');

  useEffect(() => {
    if (!item) return;
    setActiveFilterId(item.initialFilterId ?? item.summaryFilters?.[0]?.id ?? 'ALL');
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  const sections: readonly S8DrillDownSection[] =
    item.sections && item.sections.length > 0
      ? item.sections
      : item.fields
        ? [{ heading: '', fields: item.fields }]
        : [];

  const visibleCards = item.detailCards
    ? activeFilterId === 'ALL'
      ? item.detailCards
      : item.detailCards.filter((card) => card.filterId === activeFilterId)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/35 p-2.5 sm:p-5 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={heading}
      onClick={onClose}
    >
      <div
        className="max-h-full w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 text-start shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">{item.kicker || heading}</p>
            <h3 className="mt-1 text-base font-semibold leading-snug text-slate-900 break-words">
              {item.title}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 break-words">{item.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] sm:min-h-9 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
          >
            {backLabel ?? closeLabel}
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {item.identityGrid && item.identityGrid.length > 0 ? (
            <dl className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-2">
              {item.identityGrid.map((field) => (
                <div key={`id-${field.label}`} className="min-w-0">
                  <dt className="text-[11px] font-medium text-slate-500">{field.label}</dt>
                  <dd
                    className={`mt-0.5 text-xs font-medium break-words ${
                      field.mono ? 'font-mono-num' : ''
                    } ${VALUE_TONE_CLASS[field.tone ?? 'neutral']}`}
                  >
                    {field.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}

          {sections.map((sec, idx) => (
            <section key={sec.heading || `sec-${idx}`}>
              {sec.heading ? (
                <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {sec.heading}
                </h4>
              ) : null}
              <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200/80 bg-slate-50/40 px-3.5">
                {sec.fields.map((field) => (
                  <div
                    key={`${sec.heading}-${field.label}`}
                    className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                  >
                    <dt className="shrink-0 text-xs text-slate-500">{field.label}</dt>
                    <dd
                      className={`text-xs font-medium text-start sm:text-end break-words ${
                        field.mono ? 'font-mono-num' : ''
                      } ${VALUE_TONE_CLASS[field.tone ?? 'neutral']}`}
                    >
                      {field.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}

          {item.summaryFilters && item.summaryFilters.length > 0 ? (
            <section>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {item.summaryFilters.map((flt) => {
                  const isActive = activeFilterId === flt.id;
                  const activeCls = FILTER_TONE_ACTIVE[flt.tone ?? 'neutral'];
                  return (
                    <button
                      key={flt.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActiveFilterId(flt.id)}
                      className={`flex min-h-[44px] flex-col justify-between rounded-lg border px-3 py-2 text-start transition-colors ${
                        isActive
                          ? activeCls
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-[11px] font-medium leading-tight opacity-85">
                        {flt.label}
                      </span>
                      <span className="mt-1 font-mono-num text-base font-semibold">
                        {flt.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {item.detailCards ? (
            <section>
              {item.cardsHeading ? (
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {item.cardsHeading}
                </h4>
              ) : null}
              {visibleCards.length === 0 ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50/50 px-4 py-4 text-xs text-slate-500">
                  {item.emptyCardsMessage || '—'}
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {visibleCards.map((card) => (
                    <li
                      key={card.id}
                      className="rounded-lg border border-slate-200 bg-white p-3.5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 break-words">
                          {card.title}
                        </span>
                        <span
                          className={`text-xs font-medium ${VALUE_TONE_CLASS[card.statusTone ?? 'neutral']}`}
                        >
                          {card.statusLabel}
                        </span>
                      </div>

                      {card.meta && card.meta.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600">
                          {card.meta.map((m) => (
                            <span key={`${card.id}-meta-${m.label}`}>
                              <span className="text-slate-500">{m.label}: </span>
                              <span className={m.mono ? 'font-mono-num text-slate-800' : 'text-slate-800'}>
                                {m.value}
                              </span>
                            </span>
                          ))}
                        </div>
                      ) : null}

                      {card.rows && card.rows.length > 0 ? (
                        <dl className="mt-2.5 divide-y divide-slate-100 border-t border-slate-100 pt-1">
                          {card.rows.map((row) => (
                            <div
                              key={`${card.id}-${row.label}`}
                              className="flex flex-col gap-0.5 py-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                            >
                              <dt className="shrink-0 text-[11px] text-slate-500">{row.label}</dt>
                              <dd
                                className={`text-xs text-start sm:text-end break-words ${
                                  row.mono ? 'font-mono-num' : ''
                                } ${VALUE_TONE_CLASS[row.tone ?? 'neutral']}`}
                              >
                                {row.value}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      ) : null}

                      {card.actionLabel && card.onAction ? (
                        <div className="mt-2.5 flex justify-end border-t border-slate-100 pt-2">
                          <button
                            type="button"
                            onClick={card.onAction}
                            className="min-h-[44px] sm:min-h-8 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#0A1E46] hover:bg-slate-100"
                          >
                            {card.actionLabel}
                          </button>
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}

          {item.noticeCards && item.noticeCards.length > 0 ? (
            <section>
              {item.noticesHeading ? (
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {item.noticesHeading}
                </h4>
              ) : null}
              <ul className="space-y-2">
                {item.noticeCards.map((card) => (
                  <li
                    key={card.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/50 p-3"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">{card.title}</span>
                      <span
                        className={`text-xs font-medium ${VALUE_TONE_CLASS[card.statusTone ?? 'neutral']}`}
                      >
                        {card.statusLabel}
                      </span>
                    </div>
                    {card.rows && card.rows.length > 0 ? (
                      <dl className="mt-2 divide-y divide-slate-200/70 border-t border-slate-200/70 pt-1">
                        {card.rows.map((row) => (
                          <div
                            key={`${card.id}-${row.label}`}
                            className="flex flex-col gap-0.5 py-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                          >
                            <dt className="shrink-0 text-[11px] text-slate-500">{row.label}</dt>
                            <dd className="text-xs text-start sm:text-end text-slate-700 break-words">
                              {row.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
                    {card.actionLabel && card.onAction ? (
                      <div className="mt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={card.onAction}
                          className="min-h-[44px] sm:min-h-8 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0A1E46] hover:bg-slate-100"
                        >
                          {card.actionLabel}
                        </button>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {item.disclosure ? (
            <details
              open={item.disclosure.defaultOpen}
              className="rounded-lg border border-slate-200 bg-slate-50/40 px-3.5 py-2.5"
            >
              <summary className="cursor-pointer select-none py-1 text-xs font-semibold text-slate-700">
                {item.disclosure.heading}
              </summary>
              <div className="mt-3 space-y-4">
                {item.disclosure.sections.map((sec) => (
                  <div key={`disc-${sec.heading}`}>
                    {sec.heading ? (
                      <h5 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {sec.heading}
                      </h5>
                    ) : null}
                    <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200/80 bg-white px-3">
                      {sec.fields.map((field) => (
                        <div
                          key={`disc-${sec.heading}-${field.label}`}
                          className="flex flex-col gap-1 py-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                        >
                          <dt className="shrink-0 text-[11px] text-slate-500">{field.label}</dt>
                          <dd
                            className={`text-xs text-start sm:text-end break-words ${
                              field.mono ? 'font-mono-num' : ''
                            } ${VALUE_TONE_CLASS[field.tone ?? 'neutral']}`}
                          >
                            {field.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            </details>
          ) : null}
        </div>

        {item.actionLabel && item.onAction ? (
          <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={item.onAction}
              className="min-h-[44px] sm:min-h-9 rounded-lg bg-[#0A1E46] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#13306E]"
            >
              {item.actionLabel}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
