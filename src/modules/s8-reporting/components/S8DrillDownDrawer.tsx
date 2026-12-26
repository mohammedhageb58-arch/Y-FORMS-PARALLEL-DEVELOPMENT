import { useEffect } from 'react';

export interface S8DrillDownDetail {
  readonly title: string;
  readonly subtitle: string;
  readonly fields: ReadonlyArray<{ readonly label: string; readonly value: string }>;
}

interface S8DrillDownDrawerProps {
  readonly item: S8DrillDownDetail | null;
  readonly heading: string;
  readonly closeLabel: string;
  readonly onClose: () => void;
}

export function S8DrillDownDrawer({
  item,
  heading,
  closeLabel,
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/35 p-3 sm:p-5 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={heading}
      onClick={onClose}
    >
      <div
        className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-start shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-medium text-slate-500">{heading}</p>
            <h3 className="mt-1 text-base font-semibold text-slate-900">{item.title}</h3>
            <p className="mt-0.5 text-xs text-slate-500">{item.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-9 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
          >
            {closeLabel}
          </button>
        </div>

        <dl className="mt-4 divide-y divide-slate-100 border-b border-slate-100">
          {item.fields.map((field) => (
            <div
              key={field.label}
              className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between"
            >
              <dt className="text-xs text-slate-500">{field.label}</dt>
              <dd className="text-xs font-medium text-slate-900 font-mono-num">{field.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
