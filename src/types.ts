export interface WorkLink {
  id: string;
  title: string;
  url: string;
  category: string;
  tag?: string;
  favorite: boolean;
}

export interface AlarmItem {
  id: string;
  time: string;
  label: string;
  enabled: boolean;
}

export interface ThemeColors {
  bg: string;
  fg: string;
  accent: string;
  outerBg?: string;
  panelBg?: string;
  fgBright?: string;
  fgMuted?: string;
  fgDim?: string;
  invFg?: string;
}

export interface ThemeEffects {
  scanlines: boolean;
  paperGrain: boolean;
  glow: boolean;
  lcdMatrix?: boolean;
}

export interface ThemeCartridge {
  id: string;
  name: string;
  version?: number;
  author?: string;
  colors: ThemeColors;
  effects: ThemeEffects;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  brandName?: string;
  categories?: string[];
  links: WorkLink[];
  notes: string;
  theme: 'light' | 'dark';
  alarms?: AlarmItem[];
  themes?: ThemeCartridge[];
  activeThemeId?: string | null;
}
