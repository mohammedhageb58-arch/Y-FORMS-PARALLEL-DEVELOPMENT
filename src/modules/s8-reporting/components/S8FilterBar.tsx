import type { S8CrewCategory, S8DateFilterScope, S8FilterState } from '../../../contracts/s8-reporting.contract.ts';
import type { S8Dictionary } from '../i18n.ts';

export interface S8DeptOption {
  readonly name: string;
  readonly nameAr?: string;
}

export interface S8ClassOption {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly titleAr?: string;
}

interface S8FilterBarProps {
  readonly filters: S8FilterState;
  readonly fleets: readonly string[];
  readonly departments: readonly S8DeptOption[];
  readonly courses: readonly string[];
  readonly classes: readonly S8ClassOption[];
  readonly isRtl?: boolean;
  readonly t: S8Dictionary;
  readonly onChange: (patch: Partial<S8FilterState>) => void;
  readonly onReset: () => void;
  readonly compact?: boolean;
}

export function S8FilterBar({
  filters,
  fleets,
  departments,
  courses,
  classes,
  isRtl = false,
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

  const dateScopeEntries: ReadonlyArray<S8DateFilterScope> = [
    'ALL_RELEVANT',
    'TASK_DEADLINE',
    'SESSION_DATE',
    'ASSESSMENT_DATE',
    'EXPIRY_DATE',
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
              <option key={d.name} value={d.name}>
                {isRtl && d.nameAr ? d.nameAr : d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Course */}
        <div>
          <label className="block text-xs font-medium text-slate-600" htmlFor="s8-course-select">
            {t.filters.course}
          </label>
          <select
            id="s8-course-select"
            value={filters.course}
            onChange={(e) => onChange({ course: e.target.value })}
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-[#0A1E46] focus:outline-none"
          >
            <option value="ALL">{t.filters.all}</option>
            {courses.map((co) => (
              <option key={co} value={co}>
                {co}
              </option>
            ))}
          </select>
        </div>

        {/* Class / Batch */}
        <div>
          <label className="block text-xs font-medium text-slate-600" htmlFor="s8-class-select">
            {t.filters.classBatch}
          </label>
          <select
            id="s8-class-select"
            value={filters.classId}
            onChange={(e) => onChange({ classId: e.target.value })}
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-[#0A1E46] focus:outline-none"
          >
            <option value="ALL">{t.filters.all}</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.code} · {isRtl && cls.titleAr ? cls.titleAr : cls.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Second filter row: Date Scope + From + To + Status */}
      <div
        className={`mt-3 grid gap-3 ${
          compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'
        }`}
      >
        <div>
          <label className="block text-xs font-medium text-slate-600" htmlFor="s8-date-scope">
            {t.filters.dateScope}
          </label>
          <select
            id="s8-date-scope"
            value={filters.dateScope}
            onChange={(e) => onChange({ dateScope: e.target.value as S8DateFilterScope })}
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-[#0A1E46] focus:outline-none"
          >
            {dateScopeEntries.map((sc) => (
              <option key={sc} value={sc}>
                {t.filters.dateScopes[sc]}
              </option>
            ))}
          </select>
        </div>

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

        <div>
          <label className="block text-xs font-medium text-slate-600" htmlFor="s8-status-select">
            {t.filters.status}
          </label>
          <select
            id="s8-status-select"
            value={filters.status}
            onChange={(e) => onChange({ status: e.target.value })}
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-[#0A1E46] focus:outline-none"
          >
            <option value="ALL">{t.filters.all}</option>
            <option value="ELIGIBLE">{t.statuses.ELIGIBLE}</option>
            <option value="EXPIRING_SOON">{t.statuses.EXPIRING_SOON}</option>
            <option value="EXPIRED">{t.statuses.EXPIRED}</option>
            <option value="AWAITING_EVIDENCE">{t.statuses.AWAITING_EVIDENCE}</option>
            <option value="INELIGIBLE">{t.statuses.INELIGIBLE}</option>
            <option value="OVERDUE">{t.taskStates.OVERDUE}</option>
            <option value="OPEN">{t.taskStates.OPEN}</option>
            <option value="ON_HOLD">{t.taskStates.ON_HOLD}</option>
            <option value="DONE">{t.taskStates.DONE}</option>
          </select>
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
