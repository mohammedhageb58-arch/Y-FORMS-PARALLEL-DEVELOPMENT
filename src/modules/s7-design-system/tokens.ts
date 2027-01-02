/** Breakpoints (px, min-width unless noted) shared by CSS media queries and JS layout decisions. */
export const BREAKPOINTS = { phoneMax: 699, tabletMax: 1099 } as const;

export type LayoutMode = 'phone' | 'tablet' | 'desktop';

export function layoutModeForWidth(width: number): LayoutMode {
  if (width <= BREAKPOINTS.phoneMax) return 'phone';
  if (width <= BREAKPOINTS.tabletMax) return 'tablet';
  return 'desktop';
}

/** Token names the stylesheet must define (checked by tests). */
export const REQUIRED_TOKENS = [
  '--ys-navy', '--ys-red', '--ys-bg', '--ys-surface', '--ys-surface-2', '--ys-line', '--ys-ink', '--ys-ink-2', '--ys-ink-3',
  '--ys-primary', '--ys-on-primary', '--ys-accent', '--ys-danger', '--ys-on-danger', '--ys-focus',
  '--ys-ok-bg', '--ys-ok-ink', '--ys-warn-bg', '--ys-warn-ink', '--ys-err-bg', '--ys-err-ink', '--ys-info-bg', '--ys-info-ink',
  '--ys-s1', '--ys-s2', '--ys-s3', '--ys-s4', '--ys-s6', '--ys-r-sm', '--ys-r-md', '--ys-r-lg',
  '--ys-font-latin', '--ys-font-arabic', '--ys-fs-sm', '--ys-fs-md', '--ys-fs-xl', '--ys-hit', '--ys-control-h',
] as const;

/** Icons whose glyph points along the reading direction and must be mirrored in RTL. */
export const DIRECTIONAL_ICONS = ['chevronEnd', 'chevronStart', 'back', 'forward', 'send'] as const;
