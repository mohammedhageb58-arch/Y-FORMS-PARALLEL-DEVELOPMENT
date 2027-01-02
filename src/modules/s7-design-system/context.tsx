import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { DICT, formatDate, formatNumber, formatTime, translate } from './i18n.ts';
import type { Digits, Lang, MsgKey } from './i18n.ts';
import { NOTICES, PEOPLE, SESSIONS, TASKS } from './fixtures.ts';
import type { Notice, Session, TaskItem } from './fixtures.ts';
import { BREAKPOINTS, layoutModeForWidth } from './tokens.ts';
import type { LayoutMode } from './tokens.ts';

export type Theme = 'light' | 'dark' | 'auto';
export type Density = 'comfortable' | 'compact';
export interface Prefs {
  lang: Lang; theme: Theme; density: Density; textScale: 100 | 112 | 125; digits: Digits; firstDow: 0 | 1 | 6; reduceMotion: boolean;
  notifyTasks: boolean; notifySchedule: boolean; notifyNotices: boolean;
}
export const DEFAULT_PREFS: Prefs = { lang: 'en', theme: 'light', density: 'comfortable', textScale: 100, digits: 'latn', firstDow: 0, reduceMotion: false, notifyTasks: true, notifySchedule: true, notifyNotices: false };
export const PREFS_KEY = 'YFORMS_S7_PREFS';

export interface ToastMsg { id: number; text: string; tone: 'ok' | 'err' | 'info' }

export interface Ctx {
  prefs: Prefs; setPref: <K extends keyof Prefs>(k: K, v: Prefs[K]) => void; resetPrefs: () => void;
  t: (key: MsgKey, params?: Record<string, string | number>) => string;
  date: (iso: string, style?: 'short' | 'long' | 'weekday' | 'day') => string;
  time: (hhmm: string) => string;
  num: (n: number) => string;
  name: (o: { nameEn: string; nameAr: string }) => string;
  pick: (en: string, ar: string) => string;
  layout: LayoutMode;
  toasts: ToastMsg[]; toast: (text: string, tone?: ToastMsg['tone']) => void; dismissToast: (id: number) => void;
  sessions: Session[]; addSession: (s: Omit<Session, 'id'>) => void;
  notices: Notice[]; patchNotice: (id: string, p: Partial<Notice>) => void;
  tasks: TaskItem[]; toggleTask: (id: string) => void; addTask: (text: string) => void;
}

const C = createContext<Ctx | null>(null);

export function useS7(): Ctx {
  const v = useContext(C);
  if (!v) throw new Error('useS7 must be used inside <S7Provider>');
  return v;
}

function loadPrefs(): Prefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Prefs>;
      return { ...DEFAULT_PREFS, ...p };
    }
  } catch { /* storage unavailable: defaults */ }
  return { ...DEFAULT_PREFS };
}

function initialLang(): Lang {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'ar' || q === 'en') return q;
  } catch { /* ignore */ }
  return loadPrefs().lang;
}

export function S7Provider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(() => ({ ...loadPrefs(), lang: initialLang() }));
  const [width, setWidth] = useState<number>(() => (typeof window === 'undefined' ? 1280 : window.innerWidth));
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const [sessions, setSessions] = useState<Session[]>(SESSIONS);
  const [notices, setNotices] = useState<Notice[]>(NOTICES);
  const [tasks, setTasks] = useState<TaskItem[]>(TASKS);

  useEffect(() => {
    const on = () => setWidth(window.innerWidth);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  useEffect(() => {
    try { window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* ignore */ }
    const de = document.documentElement;
    de.lang = prefs.lang;
    de.dir = prefs.lang === 'ar' ? 'rtl' : 'ltr';
  }, [prefs]);

  const setPref = useCallback(<K extends keyof Prefs>(k: K, v: Prefs[K]) => setPrefs((p) => ({ ...p, [k]: v })), []);
  const resetPrefs = useCallback(() => setPrefs((p) => ({ ...DEFAULT_PREFS, lang: p.lang })), []);
  const { lang, digits } = prefs;

  const value = useMemo<Ctx>(() => {
    const toast = (text: string, tone: ToastMsg['tone'] = 'ok') => {
      const id = Date.now() + Math.random();
      setToasts((l) => [...l.slice(-2), { id, text, tone }]);
      window.setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), 4500);
    };
    return {
      prefs, setPref, resetPrefs,
      t: (key, params) => translate(lang, key, params),
      date: (iso, style) => formatDate(iso, lang, digits, style),
      time: (hhmm) => formatTime(hhmm, lang, digits),
      num: (n) => formatNumber(n, lang, digits),
      name: (o) => (lang === 'ar' ? o.nameAr : o.nameEn),
      pick: (en, ar) => (lang === 'ar' ? ar : en),
      layout: layoutModeForWidth(width),
      toasts, toast, dismissToast: (id) => setToasts((l) => l.filter((x) => x.id !== id)),
      sessions,
      addSession: (s) => setSessions((l) => [...l, { ...s, id: `se-new-${l.length + 1}` }]),
      notices,
      patchNotice: (id, p) => setNotices((l) => l.map((n) => (n.id === id ? { ...n, ...p } : n))),
      tasks,
      toggleTask: (id) => setTasks((l) => l.map((x) => (x.id === id ? { ...x, done: !x.done } : x))),
      addTask: (text) => setTasks((l) => [{ id: `t-new-${l.length + 1}`, en: text, ar: text, due: null, done: false }, ...l]),
    };
  }, [prefs, setPref, resetPrefs, lang, digits, width, toasts, sessions, notices, tasks]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

export const PHONE_MAX = BREAKPOINTS.phoneMax;
export const PEOPLE_COUNT = PEOPLE.length;
export const DICT_KEYS = Object.keys(DICT.en) as MsgKey[];
