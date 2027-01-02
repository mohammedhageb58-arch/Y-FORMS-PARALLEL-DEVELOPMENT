import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';
import { Button, Icon } from './primitives.tsx';
import { useS7 } from '../context.tsx';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Keeps Tab focus inside `root`, closes on Escape, moves focus in on mount and restores it on unmount. */
export function useFocusTrap(root: { current: HTMLElement | null }, onClose: () => void) {
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const el = root.current;
    const items = () => (el ? Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => n.offsetParent !== null || n === document.activeElement) : []);
    (items()[0] ?? el)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
      if (e.key !== 'Tab') return;
      const list = items();
      if (!list.length) { e.preventDefault(); return; }
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (el && !el.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => { document.removeEventListener('keydown', onKey, true); opener?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export function Dialog({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const tid = useId();
  useFocusTrap(ref, onClose);
  return (
    <div className="ys-dialog-wrap" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="ys-dialog" role="dialog" aria-modal="true" aria-labelledby={tid} ref={ref} tabIndex={-1}>
        <h2 className="ys-dialog-head" id={tid}>{title}</h2>
        <div className="ys-dialog-body">{children}</div>
        <div className="ys-dialog-foot">{footer}</div>
      </div>
    </div>
  );
}

export interface MenuItem { key: string; label: string; onSelect?: () => void; danger?: boolean; text?: boolean }

export function Menu({ label, trigger, items, up }: { label: string; trigger: ReactNode; items: MenuItem[]; up?: boolean }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement | null>(null);
  const list = useRef<HTMLUListElement | null>(null);
  const wrap = useRef<HTMLDivElement | null>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>('button')?.focus();
    const out = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', out);
    return () => document.removeEventListener('mousedown', out);
  }, [open]);

  const close = (refocus = true) => { setOpen(false); if (refocus) btn.current?.focus(); };
  const onKey = (e: ReactKeyboardEvent<HTMLUListElement>) => {
    const btns = Array.from(list.current?.querySelectorAll<HTMLElement>('button') ?? []);
    const i = btns.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); btns[(i + 1) % btns.length]?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length]?.focus(); }
    else if (e.key === 'Home') { e.preventDefault(); btns[0]?.focus(); }
    else if (e.key === 'End') { e.preventDefault(); btns[btns.length - 1]?.focus(); }
    else if (e.key === 'Tab') setOpen(false);
  };

  return (
    <div className="ys-menu-anchor" ref={wrap}>
      <button ref={btn} type="button" className="ys-iconbtn" aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' && !open) { e.preventDefault(); setOpen(true); } }}>
        {trigger}
      </button>
      {open ? (
        <ul className="ys-menu" id={id} role="menu" aria-label={label} ref={list} onKeyDown={onKey} data-up={up ? 'true' : undefined}>
          {items.map((it) => (
            <li role="none" key={it.key}>
              {it.text ? <div className="ys-menu-text" role="presentation">{it.label}</div> : (
                <button type="button" role="menuitem" data-danger={it.danger ? 'true' : undefined} onClick={() => { it.onSelect?.(); close(); }}>{it.label}</button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Text-labelled variant of the menu trigger for use in content areas. */
export function MenuButton({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement | null>(null);
  const list = useRef<HTMLUListElement | null>(null);
  const wrap = useRef<HTMLDivElement | null>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>('button')?.focus();
    const out = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', out);
    return () => document.removeEventListener('mousedown', out);
  }, [open]);
  const close = () => { setOpen(false); btn.current?.focus(); };
  const onKey = (e: ReactKeyboardEvent<HTMLUListElement>) => {
    const btns = Array.from(list.current?.querySelectorAll<HTMLElement>('button') ?? []);
    const i = btns.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); btns[(i + 1) % btns.length]?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length]?.focus(); }
    else if (e.key === 'Tab') setOpen(false);
  };
  return (
    <div className="ys-menu-anchor" ref={wrap}>
      <button ref={btn} type="button" className="ys-btn" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen((o) => !o)}>
        {label}<Icon name="sortDown" />
      </button>
      {open ? (
        <ul className="ys-menu" id={id} role="menu" aria-label={label} ref={list} onKeyDown={onKey} style={{ insetInlineEnd: 'auto', insetInlineStart: 0 }}>
          {items.map((it) => (
            <li role="none" key={it.key}>
              <button type="button" role="menuitem" data-danger={it.danger ? 'true' : undefined} onClick={() => { it.onSelect?.(); close(); }}>{it.label}</button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function Toasts() {
  const { toasts, dismissToast, t } = useS7();
  return (
    <div className="ys-toasts" role="region" aria-label={t('toolbar.notifications')}>
      {toasts.map((x) => (
        <div key={x.id} className="ys-toast" data-tone={x.tone} role={x.tone === 'err' ? 'alert' : 'status'}>
          <span style={{ flex: 1 }}>{x.text}</span>
          <button type="button" className="ys-iconbtn" style={{ color: 'inherit' }} aria-label={t('common.close')} onClick={() => dismissToast(x.id)}><Icon name="close" /></button>
        </div>
      ))}
    </div>
  );
}

export function DialogActions({ onCancel, onConfirm, confirmLabel, cancelLabel, danger }: { onCancel: () => void; onConfirm: () => void; confirmLabel: string; cancelLabel: string; danger?: boolean }) {
  return (
    <>
      <Button onClick={onCancel}>{cancelLabel}</Button>
      <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{confirmLabel}</Button>
    </>
  );
}
