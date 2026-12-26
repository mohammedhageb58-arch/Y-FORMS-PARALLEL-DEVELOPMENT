import type { ReactNode } from 'react';

export interface S8Column<T> {
  readonly key: string;
  readonly header: string;
  readonly align?: 'start' | 'end';
  readonly render: (row: T) => ReactNode;
  readonly mobileLabel?: string;
}

interface S8DataTableProps<T> {
  readonly title: string;
  readonly subtitle?: string;
  readonly columns: readonly S8Column<T>[];
  readonly rows: readonly T[];
  readonly getRowKey: (row: T) => string;
  readonly onRowClick?: (row: T) => void;
  readonly emptyLabel: string;
  readonly emptyHint?: string;
  readonly onResetFilters?: () => void;
  readonly resetLabel?: string;
  readonly isMobilePreview?: boolean;
  readonly actionSlot?: ReactNode;
}

export function S8DataTable<T>({
  title,
  subtitle,
  columns,
  rows,
  getRowKey,
  onRowClick,
  emptyLabel,
  emptyHint,
  onResetFilters,
  resetLabel,
  isMobilePreview = false,
  actionSlot,
}: S8DataTableProps<T>) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {subtitle ? <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p> : null}
        </div>
        {actionSlot ? <div className="flex items-center gap-2">{actionSlot}</div> : null}
      </div>

      {rows.length === 0 ? (
        <div className="px-5 py-10 text-center text-xs text-slate-500">
          <p className="font-medium text-slate-700">{emptyLabel}</p>
          {emptyHint ? <p className="mx-auto mt-1 max-w-md text-slate-500">{emptyHint}</p> : null}
          {onResetFilters && resetLabel ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-3 min-h-8 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {resetLabel}
            </button>
          ) : null}
        </div>
      ) : (
        <>
          {/* Mobile stacked rows (< sm or forced mobile preview) */}
          <div className={`${isMobilePreview ? 'block' : 'block sm:hidden'} divide-y divide-slate-100`}>
            {rows.map((row) => (
              <div
                key={getRowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                role={onRowClick ? 'button' : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onRowClick(row);
                        }
                      }
                    : undefined
                }
                className={`space-y-2 px-4 py-3.5 text-start ${
                  onRowClick ? 'cursor-pointer hover:bg-slate-50' : ''
                }`}
              >
                {columns.map((col, idx) => (
                  <div key={col.key} className="flex items-baseline justify-between gap-3 text-xs">
                    <span className="text-slate-500">{col.mobileLabel ?? col.header}</span>
                    <span className={idx === 0 ? 'font-semibold text-slate-900' : 'text-slate-700'}>
                      {col.render(row)}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Desktop & Tablet structured hairline table */}
          <div className={`${isMobilePreview ? 'hidden' : 'hidden sm:block'} overflow-x-auto`}>
            <table className="w-full border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      scope="col"
                      className={`px-4 py-2.5 font-medium whitespace-nowrap ${
                        col.align === 'end' ? 'text-end' : 'text-start'
                      }`}
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr
                    key={getRowKey(row)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    tabIndex={onRowClick ? 0 : undefined}
                    onKeyDown={
                      onRowClick
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onRowClick(row);
                            }
                          }
                        : undefined
                    }
                    className={`transition-colors ${
                      onRowClick
                        ? 'cursor-pointer hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#0A1E46]'
                        : 'hover:bg-slate-50/50'
                    }`}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-2.5 text-slate-700 ${
                          col.align === 'end' ? 'text-end font-mono-num' : 'text-start'
                        }`}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
