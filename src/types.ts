export interface WorkLink {
  id: string;
  title: string;
  url: string;
  category: string;
  tag?: string;
  favorite: boolean;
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
}

export interface AlarmItem {
  id: string;
  time: string;
  label: string;
  enabled: boolean;
}
