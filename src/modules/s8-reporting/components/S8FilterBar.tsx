import type { S8CrewCategory, S8FilterState } from '../../../contracts/s8-reporting.contract.ts';
import type { S8Dictionary } from '../i18n.ts';

interface S8FilterBarProps {
  readonly filters: S8FilterState;
  readonly fleets: readonly string[];
  readonly departments: readonly string[];
  readonly t: S8Dictionary;
  readonly onChange: (patch: Partial<S8FilterState>) => void;
  readonly onReset: () => void;
  readonly compact?: boolean;
}

export function S8FilterBar({
  filters,
  fleets,
  departments,
  t,
  onChange,
  onReset,
  compact = false,
}: S8FilterBarProps) {
  const categories: ReadonlyArray<{ id: S8CrewCategory; label: string }> = [
    { id: 'All', label: t.filters.all },
    { id: 'Flight', label: t.filters.flight },
    { id: 'Cabin', label: t.filters.cabin },
    { id: 'Ground', label: t.filters.ground },
  ];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 no-print">
      <div
        className={`grid gap-3 ${
          compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-6'
        }`}
      >
        {/* Search */}
        <div className={compact ? '' : 'xl:col-span-2'}>
          <label className="block text-xs font-medium text-slate-600" htmlFor="s8-search-input">
            {t.filters.searchPlaceholder}
          </label>
          <input
            id="s8-search-input"
            type="search"
            value={filters.searchQuery}
            onChange={(e) => onChange({ searchQuery: e.target.value })}
            placeholder={t.filters.searchPlaceholder}
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0A1E46] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Fleet */}
        <div>
          <label className="block text-xs font-medium text-slate-600" htmlFor="s8-fleet-select">
            {t.filters.fleet}
          </label>
          <select
            id="s8-fleet-select"
            value={filters.fleet}
            onChange={(e) => onChange({ fleet: e.target.value })}
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-[#0A1E46] focus:outline-none"
          >
            <option value="ALL">{t.filters.all}</option>
            {fleets.map((fl) => (
              <option key={fl} value={fl}>
                {fl}
              </option>
            ))}
          </select>
        </div>

        {/* Department */}
        <div>
          <label className="block text-xs font-medium text-slate-600" htmlFor="s8-dept-select">
            {t.filters.department}
          </label>
          <select
            id="s8-dept-select"
            value={filters.department}
            onChange={(e) => onChange({ department: e.target.value })}
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-[#0A1E46] focus:outline-none"
          >
            <option value="ALL">{t.filters.all}</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {/* Date From */}
        <div>
          <label className="block text-xs font-medium text-slate-600" htmlFor="s8-date-from">
            {t.filters.dateFrom}
          </label>
          <input
            id="s8-date-from"
            type="date"
            value={filters.dateFrom}
            onChange={(e) => onChange({ dateFrom: e.target.value })}
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-mono-num text-slate-900 focus:border-[#0A1E46] focus:outline-none"
          />
        </div>

        {/* Date To */}
        <div>
          <label className="block text-xs font-medium text-slate-600" htmlFor="s8-date-to">
            {t.filters.dateTo}
          </label>
          <input
            id="s8-date-to"
            type="date"
            value={filters.dateTo}
            onChange={(e) => onChange({ dateTo: e.target.value })}
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-mono-num text-slate-900 focus:border-[#0A1E46] focus:outline-none"
          />
        </div>
      </div>

      {/* Category segmented bar + reset action */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <div
          role="group"
          aria-label={t.filters.category}
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {categories.map((cat) => {
            const active = filters.category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onChange({ category: cat.id })}
                className={`min-h-8 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-white text-[#0A1E46] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onReset}
          className="min-h-9 rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
        >
          {t.resetFilters}
        </button>
      </div>
    </section>
  );
}
