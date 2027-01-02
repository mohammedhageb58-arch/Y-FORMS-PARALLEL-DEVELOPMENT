import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { DIRECTIONAL_ICONS } from '../tokens.ts';

const PATHS: Record<string, ReactNode> = {
  overview: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  schedule: <><rect x="3" y="4.5" width="18" height="16" rx="2.5" /><path d="M3 9.5h18M8 3v3M16 3v3" /></>,
  directory: <><path d="M3 7.5a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></>,
  notices: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></>,
  tasks: <><circle cx="12" cy="12" r="9" /><path d="m8 12.5 2.6 2.6L16 9.5" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" /></>,
  components: <><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /></>,
  more: <><circle cx="5" cy="12" r="1.3" /><circle cx="12" cy="12" r="1.3" /><circle cx="19" cy="12" r="1.3" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></>,
  bell: <><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 21h4" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" /></>,
  panel: <><rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M15 4v16" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  flag: <><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></>,
  archive: <><rect x="3" y="4" width="18" height="5" rx="1.5" /><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4" /></>,
  list: <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" /></>,
  sortUp: <path d="m7 14 5-5 5 5" />,
  sortDown: <path d="m7 10 5 5 5-5" />,
  warn: <><path d="M12 3.5 2.5 20h19z" /><path d="M12 10v5M12 17.5h.01" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  palette: <><path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-1.3-1-1.5-1-2.7 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z" /><circle cx="7.5" cy="11" r=".8" /><circle cx="10" cy="7.5" r=".8" /><circle cx="15" cy="7.5" r=".8" /></>,
  accessibility: <><circle cx="12" cy="4.5" r="1.8" /><path d="M4.5 8.5 12 10l7.5-1.5M12 10v4.5M8.5 21 12 14.5 15.5 21" /></>,
  chevronEnd: <path d="m9 5 7 7-7 7" />,
  chevronStart: <path d="m15 5-7 7 7 7" />,
  back: <path d="M19 12H5M11 5l-7 7 7 7" />,
  forward: <path d="M5 12h14M13 5l7 7-7 7" />,
  send: <path d="M3 11.5 21 3l-8.5 18-2.2-7.3z" />,
};

export function Icon({ name, label }: { name: string; label?: string }) {
  const mirror = (DIRECTIONAL_ICONS as readonly string[]).includes(name);
  return (
    <svg className={`ys-icon${mirror ? ' ys-mirror' : ''}`} viewBox="0 0 24 24" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false" data-icon={name}>
      {PATHS[name] ?? PATHS.more}
    </svg>
  );
}

type Variant = 'primary' | 'secondary' | 'plain' | 'danger';

export function Button({ variant = 'secondary', icon, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; icon?: string }) {
  return (
    <button type="button" className="ys-btn" data-variant={variant} {...rest}>
      {icon ? <Icon name={icon} /> : null}
      {children}
    </button>
  );
}

export function IconButton({ icon, label, pressed, dot, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: string; label: string; pressed?: boolean; dot?: boolean }) {
  return (
    <button type="button" className="ys-iconbtn" aria-label={label} title={label} aria-pressed={pressed} {...rest}>
      <Icon name={icon} />
      {dot ? <span className="ys-dot" aria-hidden="true" /> : null}
    </button>
  );
}

export type Tone = 'ok' | 'warn' | 'err' | 'info' | 'neutral';
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className="ys-badge" data-tone={tone}>{children}</span>;
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="ys-card">
      {title ? <h3 className="ys-card-title">{title}</h3> : null}
      {children}
    </section>
  );
}

export function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className="ys-field">
      <label className="ys-label" htmlFor={id}>{label}</label>
      {children}
      {error ? <div className="ys-error" id={`${id}-err`} role="alert">{error}</div> : hint ? <div className="ys-hint" id={`${id}-hint`}>{hint}</div> : null}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <span className="ys-switch-hit">
      <button type="button" role="switch" aria-checked={checked} aria-label={label} className="ys-switch" onClick={() => onChange(!checked)} />
    </span>
  );
}

export interface SegOption<V extends string | number> { value: V; label: string }
export function Segmented<V extends string | number>({ value, options, onChange, label }: { value: V; options: SegOption<V>[]; onChange: (v: V) => void; label: string }) {
  return (
    <div className="ys-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function SideItem({ label, current, onClick, icon, count, swatch }: { label: string; current: boolean; onClick: () => void; icon?: string; count?: string; swatch?: string }) {
  return (
    <button type="button" className="ys-side-item" aria-current={current ? 'true' : undefined} onClick={onClick}>
      {swatch ? <span className="ys-swatch" style={{ background: swatch }} aria-hidden="true" /> : icon ? <Icon name={icon} /> : null}
      <span>{label}</span>
      {count ? <span className="ys-count ys-num">{count}</span> : null}
    </button>
  );
}

export function Avatar({ text, size }: { text: string; size?: 'lg' }) {
  return <span className="ys-avatar" data-size={size} aria-hidden="true">{text}</span>;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '');
}
