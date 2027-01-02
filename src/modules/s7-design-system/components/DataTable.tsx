import { useMemo, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Icon } from './primitives.tsx';

export interface Column<R> { key: string; label: string; sortValue?: (r: R) => string | number; render: (r: R) => ReactNode; end?: boolean; optional?: boolean }

export function DataTable<R extends { id: string }>({ columns, rows, selectedId, onSelect, label }: { columns: Column<R>[]; rows: R[]; selectedId: string | null; onSelect: (r: R) => void; label: string }) {
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sortValue) return rows;
    const sv = col.sortValue;
    return [...rows].sort((a, b) => {
      const x = sv(a);
      const y = sv(b);
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
    });
  }, [rows, sort, columns]);

  const onRowKey = (e: KeyboardEvent<HTMLTableRowElement>, r: R) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(r); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); (e.currentTarget.nextElementSibling as HTMLElement | null)?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); (e.currentTarget.previousElementSibling as HTMLElement | null)?.focus(); }
  };

  return (
    <div className="ys-tablewrap">
      <table className="ys-table" aria-label={label}>
        <thead>
          <tr>
            {columns.map((c) => {
              const active = sort?.key === c.key;
              return (
                <th key={c.key} scope="col" className={`${c.end ? 'ys-end' : ''}${c.optional ? ' ys-col-opt' : ''}`.trim() || undefined} aria-sort={active ? (sort!.dir === 1 ? 'ascending' : 'descending') : c.sortValue ? 'none' : undefined}>
                  {c.sortValue ? (
                    <button type="button" onClick={() => setSort(active && sort!.dir === 1 ? { key: c.key, dir: -1 } : { key: c.key, dir: 1 })}>
                      {c.label}{active ? <Icon name={sort!.dir === 1 ? 'sortUp' : 'sortDown'} /> : null}
                    </button>
                  ) : c.label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.id} tabIndex={0} aria-current={r.id === selectedId ? "true" : undefined} onClick={() => onSelect(r)} onKeyDown={(e) => onRowKey(e, r)}>
              {columns.map((c) => <td key={c.key} className={`${c.end ? 'ys-end' : ''}${c.optional ? ' ys-col-opt' : ''}`.trim() || undefined}>{c.render(r)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
