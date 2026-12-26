import { useEffect } from 'react';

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

export interface S8DrillDownDetail {
  readonly title: string;
  readonly subtitle: string;
  readonly fields?: readonly S8DrillDownField[];
  readonly sections?: readonly S8DrillDownSection[];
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

export function S8DrillDownDrawer({
  item,
  heading,
  closeLabel,
  backLabel,
  onClose,
}: S8DrillDownDrawerProps) {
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/35 p-3 sm:p-5 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={heading}
      onClick={onClose}
    >
      <div
        className="max-h-full w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-start shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">{heading}</p>
            <h3 className="mt-1 text-base font-semibold leading-snug text-slate-900">{item.title}</h3>
            <p className="mt-0.5 text-xs text-slate-500">{item.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-9 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
          >
            {backLabel ?? closeLabel}
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {sections.map((sec, idx) => (
            <section key={sec.heading || `sec-${idx}`}>
              {sec.heading ? (
                <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {sec.heading}
                </h4>
              ) : null}
              <dl className="divide-y divide-slate-100 rounded-lg border border-slate-100 bg-slate-50/40 px-3.5">
                {sec.fields.map((field) => (
                  <div
                    key={`${sec.heading}-${field.label}`}
                    className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                  >
                    <dt className="shrink-0 text-xs text-slate-500">{field.label}</dt>
                    <dd
                      className={`text-xs font-medium text-end break-words ${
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
        </div>

        {item.actionLabel && item.onAction ? (
          <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={item.onAction}
              className="min-h-9 rounded-lg bg-[#0A1E46] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#13306E]"
            >
              {item.actionLabel}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
