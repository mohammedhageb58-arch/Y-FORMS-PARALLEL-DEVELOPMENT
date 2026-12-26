interface S8StateNoticeProps {
  readonly variant: 'loading' | 'empty' | 'error' | 'unavailable';
  readonly title: string;
  readonly body: string;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
}

export function S8StateNotice({
  variant,
  title,
  body,
  actionLabel,
  onAction,
}: S8StateNoticeProps) {
  if (variant === 'loading') {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6" aria-busy="true">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <p className="mt-1 text-xs text-slate-500">{body}</p>
        </div>
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="grid grid-cols-4 gap-3 rounded-lg border border-slate-100 bg-slate-50/70 px-4 py-3"
            >
              <div className="h-3 rounded bg-slate-200/70" />
              <div className="h-3 rounded bg-slate-200/70" />
              <div className="h-3 rounded bg-slate-200/70" />
              <div className="h-3 rounded bg-slate-200/70" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  const borderTone =
    variant === 'error'
      ? 'border-red-200 bg-red-50/40'
      : variant === 'unavailable'
        ? 'border-amber-200 bg-amber-50/40'
        : 'border-slate-200 bg-white';

  const titleTone =
    variant === 'error'
      ? 'text-red-900'
      : variant === 'unavailable'
        ? 'text-amber-900'
        : 'text-slate-900';

  return (
    <section className={`rounded-xl border p-8 text-center ${borderTone}`}>
      <h3 className={`text-sm font-semibold ${titleTone}`}>{title}</h3>
      <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-slate-600">{body}</p>
      {actionLabel && onAction ? (
        <div className="mt-5">
          <button
            type="button"
            onClick={onAction}
            className="min-h-10 rounded-lg bg-[#0A1E46] px-5 py-2 text-xs font-medium text-white whitespace-nowrap hover:bg-[#13306E]"
          >
            {actionLabel}
          </button>
        </div>
      ) : null}
    </section>
  );
}
