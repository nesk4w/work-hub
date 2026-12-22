import ambarThemeJson from '../../themes/ambar.theme.json';
import papelThemeJson from '../../themes/papel.theme.json';
import cryoThemeJson from '../../themes/cryo.theme.json';
import olivaThemeJson from '../../themes/oliva.theme.json';
import sinalThemeJson from '../../themes/sinal.theme.json';
import type { ThemeCartridge } from '../types';

export const DEFAULT_THEMES: ThemeCartridge[] = [
  ambarThemeJson as ThemeCartridge,
  papelThemeJson as ThemeCartridge,
  cryoThemeJson as ThemeCartridge,
  olivaThemeJson as ThemeCartridge,
  sinalThemeJson as ThemeCartridge,
];

export const SYSTEM_FALLBACK_THEME: ThemeCartridge = {
  id: '__sys_base__',
  name: 'BASE',
  version: 1,
  author: 'System',
  colors: {
    bg: '#101010',
    fg: '#d4d4d4',
    accent: '#d4d4d4',
    outerBg: '#080808',
    panelBg: '#161616',
    fgBright: '#f5f5f5',
    fgMuted: '#8a8a8a',
    fgDim: '#525252',
    invFg: '#101010',
  },
  effects: {
    scanlines: true,
    paperGrain: false,
    glow: true,
  },
};

function isValidHex(color: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(color);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function resolveThemeVars(theme: ThemeCartridge): Record<string, string> {
  const bg = isValidHex(theme.colors.bg) ? theme.colors.bg : '#090703';
  const fg = isValidHex(theme.colors.fg) ? theme.colors.fg : '#f6b93b';
  const accent = isValidHex(theme.colors.accent) ? theme.colors.accent : fg;
  const isLightBg = luminance(bg) > 0.45;

  const outerBg =
    theme.colors.outerBg && isValidHex(theme.colors.outerBg)
      ? theme.colors.outerBg
      : mixHex(bg, isLightBg ? '#000000' : '#000000', isLightBg ? 0.08 : 0.45);
  const panelBg =
    theme.colors.panelBg && isValidHex(theme.colors.panelBg)
      ? theme.colors.panelBg
      : mixHex(bg, fg, 0.06);
  const fgBright =
    theme.colors.fgBright && isValidHex(theme.colors.fgBright)
      ? theme.colors.fgBright
      : mixHex(fg, isLightBg ? '#000000' : '#ffffff', 0.28);
  const fgMuted =
    theme.colors.fgMuted && isValidHex(theme.colors.fgMuted)
      ? theme.colors.fgMuted
      : mixHex(fg, bg, 0.28);
  const fgDim =
    theme.colors.fgDim && isValidHex(theme.colors.fgDim)
      ? theme.colors.fgDim
      : mixHex(fg, bg, 0.56);

  const [fr, fgr, fb] = hexToRgb(fg);
  const lineSoft = `rgba(${fr}, ${fgr}, ${fb}, ${isLightBg ? '0.32' : '0.28'})`;
  const [ar, ag, ab] = hexToRgb(accent);
  const glow = theme.effects.glow
    ? isLightBg
      ? `0 0 5px rgba(${fr}, ${fgr}, ${fb}, 0.28), 0 0 12px rgba(${fr}, ${fgr}, ${fb}, 0.14)`
      : `0 0 10px rgba(${fr}, ${fgr}, ${fb}, 0.58), 0 0 22px rgba(${fr}, ${fgr}, ${fb}, 0.3)`
    : 'none';
  const glowStrong = theme.effects.glow
    ? isLightBg
      ? `0 0 10px rgba(${ar}, ${ag}, ${ab}, 0.32), 0 0 22px rgba(${ar}, ${ag}, ${ab}, 0.18)`
      : `0 0 18px rgba(${ar}, ${ag}, ${ab}, 0.72), 0 0 38px rgba(${ar}, ${ag}, ${ab}, 0.38)`
    : 'none';

  const invFg =
    theme.colors.invFg && isValidHex(theme.colors.invFg)
      ? theme.colors.invFg
      : luminance(accent) > 0.42
        ? '#0b0b09'
        : '#f4f4ee';

  return {
    '--outer-bg': outerBg,
    '--bg': bg,
    '--bg-panel': panelBg,
    '--fg': fg,
    '--fg-bright': fgBright,
    '--fg-muted': fgMuted,
    '--fg-dim': fgDim,
    '--line': fg,
    '--line-soft': lineSoft,
    '--inv-bg': accent,
    '--inv-fg': invFg,
    '--glow': glow,
    '--glow-strong': glowStrong,
    '--scan-opacity': theme.effects.scanlines ? (isLightBg ? '0.22' : '0.34') : '0',
    '--paper-opacity': theme.effects.paperGrain ? '0.42' : '0',
  };
}

export function applyThemeToDocument(theme: ThemeCartridge): void {
  const vars = resolveThemeVars(theme);
  const root = document.documentElement;
  Object.entries(vars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
  root.classList.toggle('paper', Boolean(theme.effects.paperGrain));
  root.classList.toggle('no-glow', !theme.effects.glow);
  root.classList.toggle('lcd-matrix', Boolean(theme.effects.lcdMatrix));
}

export function parseThemeFile(rawJson: string): ThemeCartridge {
  const parsed = JSON.parse(rawJson) as Partial<ThemeCartridge>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Arquivo de tema inválido');
  }
  const name = typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim().toUpperCase() : '';
  const colors = parsed.colors;
  if (!name || !colors || !isValidHex(colors.bg) || !isValidHex(colors.fg) || !isValidHex(colors.accent)) {
    throw new Error('Tema precisa de name e colors (bg, fg, accent) em hex (#RRGGBB)');
  }
  const idBase =
    typeof parsed.id === 'string' && parsed.id.trim()
      ? parsed.id.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-')
      : name.toLowerCase().replace(/[^a-z0-9-_]/g, '-');

  return {
    id: idBase || `theme-${Date.now()}`,
    name,
    version: typeof parsed.version === 'number' ? parsed.version : 1,
    author: typeof parsed.author === 'string' ? parsed.author : 'Custom',
    colors: {
      bg: colors.bg.toLowerCase(),
      fg: colors.fg.toLowerCase(),
      accent: colors.accent.toLowerCase(),
      ...(colors.outerBg && isValidHex(colors.outerBg) ? { outerBg: colors.outerBg.toLowerCase() } : {}),
      ...(colors.panelBg && isValidHex(colors.panelBg) ? { panelBg: colors.panelBg.toLowerCase() } : {}),
      ...(colors.fgBright && isValidHex(colors.fgBright) ? { fgBright: colors.fgBright.toLowerCase() } : {}),
      ...(colors.fgMuted && isValidHex(colors.fgMuted) ? { fgMuted: colors.fgMuted.toLowerCase() } : {}),
      ...(colors.fgDim && isValidHex(colors.fgDim) ? { fgDim: colors.fgDim.toLowerCase() } : {}),
      ...(colors.invFg && isValidHex(colors.invFg) ? { invFg: colors.invFg.toLowerCase() } : {}),
    },
    effects: {
      scanlines: Boolean(parsed.effects?.scanlines),
      paperGrain: Boolean(parsed.effects?.paperGrain),
      glow: Boolean(parsed.effects?.glow),
      lcdMatrix: Boolean(parsed.effects?.lcdMatrix),
    },
  };
}

export function downloadThemeCartridge(theme: ThemeCartridge): void {
  const payload: ThemeCartridge = {
    id: theme.id,
    name: theme.name,
    version: theme.version ?? 1,
    author: theme.author ?? 'AmberDeck',
    colors: {
      bg: theme.colors.bg,
      fg: theme.colors.fg,
      accent: theme.colors.accent,
    },
    effects: {
      scanlines: Boolean(theme.effects.scanlines),
      paperGrain: Boolean(theme.effects.paperGrain),
      glow: Boolean(theme.effects.glow),
      ...(theme.effects.lcdMatrix ? { lcdMatrix: true } : {}),
    },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${theme.id || 'tema'}.theme.json`;
  a.click();
  URL.revokeObjectURL(url);
}
