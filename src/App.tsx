import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_CATEGORIES, DEFAULT_LINKS, DEFAULT_NOTES } from './data/defaultLinks';
import { LinkModal } from './components/LinkModal';
import { QuickNotes } from './components/QuickNotes';
import { StandbyScreen } from './components/StandbyScreen';
import { AlarmModal } from './components/AlarmModal';
import { ThemesPage } from './components/ThemesPage';
import { AudioModal, type AudioSourceTab, type RadioStation, type RadioStatus } from './components/AudioModal';
import { playAlarmChime, playUiTick } from './utils/sfx';
import { ambientSynth } from './utils/soundtrackEngine';
import {
  DEFAULT_THEMES,
  SYSTEM_FALLBACK_THEME,
  applyThemeToDocument,
} from './utils/themeEngine';
import type { AlarmItem, BackupPayload, ThemeCartridge, WorkLink } from './types';

const DEFAULT_BRAND = 'AmberDeck';

const STORAGE_KEYS = {
  links: 'workhub_links_v2',
  categories: 'workhub_categories_v1',
  brand: 'workhub_brand_v1',
  notes: 'workhub_notes_v2',
  alarms: 'workhub_alarms_v1',
  themes: 'amberdeck_themes_v5',
  activeThemeId: 'amberdeck_active_theme_v1',
  clockFormat: 'workhub_grid_clock_12h_v1',
  soundEnabled: 'workhub_grid_sfx_v1',
  audioVolume: 'amberdeck_audio_volume_v1',
  radioUrl: 'amberdeck_radio_url_v1',
  radioStations: 'amberdeck_radio_stations_v1',
};

const CATEGORY_SHORT: Record<string, string> = {
  'Suporte/TRE-CE': 'Suporte',
  'E-mail e agenda': 'E-mail',
  Projetos: 'Projetos',
  Design: 'Design',
  Estudos: 'Estudos',
  'Ferramentas IA': 'IA',
};

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getInitialBrand(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.brand);
    return saved && saved.trim() ? saved.trim() : DEFAULT_BRAND;
  } catch {
    return DEFAULT_BRAND;
  }
}

function getInitialCategories(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.categories);
    if (raw === null) return DEFAULT_CATEGORIES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_CATEGORIES;
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

function getInitialLinks(): WorkLink[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.links);
    if (raw === null) return DEFAULT_LINKS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_LINKS;
  } catch {
    return DEFAULT_LINKS;
  }
}

function getInitialAlarms(): AlarmItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.alarms);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getInitialThemes(): ThemeCartridge[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.themes);
    if (raw === null) return DEFAULT_THEMES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_THEMES;
  } catch {
    return DEFAULT_THEMES;
  }
}

function getInitialActiveThemeId(initialThemes: ThemeCartridge[]): string | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.activeThemeId);
    if (saved === '') return null;
    if (saved && initialThemes.some((t) => t.id === saved)) return saved;
  } catch {
    // ignore
  }
  return initialThemes[0]?.id ?? null;
}

function getInitialClockFormat(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.clockFormat) !== 'false';
  } catch {
    return true;
  }
}

function getInitialSoundEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.soundEnabled) !== 'false';
  } catch {
    return true;
  }
}

function extractDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

function formatGridDate(d: Date): string {
  return `${d.getDate()}-${MONTHS_EN[d.getMonth()]}-${String(d.getFullYear()).slice(-2)}`;
}

function formatClock(d: Date, use12h: boolean): string {
  if (!use12h) {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  let h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const ampm = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
}

export const App: React.FC = () => {
  const [brandName, setBrandName] = useState<string>(getInitialBrand);
  const [editingBrand, setEditingBrand] = useState(false);
  const [brandDraft, setBrandDraft] = useState(brandName);
  const [baseCategories, setBaseCategories] = useState<string[]>(getInitialCategories);
  const [links, setLinks] = useState<WorkLink[]>(getInitialLinks);
  const [notes, setNotes] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.notes) ?? DEFAULT_NOTES;
    } catch {
      return DEFAULT_NOTES;
    }
  });
  const [alarms, setAlarms] = useState<AlarmItem[]>(getInitialAlarms);
  const [themes, setThemes] = useState<ThemeCartridge[]>(getInitialThemes);
  const [activeThemeId, setActiveThemeId] = useState<string | null>(() =>
    getInitialActiveThemeId(getInitialThemes()),
  );
  const [use12h, setUse12h] = useState<boolean>(getInitialClockFormat);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(getInitialSoundEnabled);

  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'dashboard' | 'standby' | 'themes'>(() => {
    try {
      const view = new URLSearchParams(window.location.search).get('view');
      if (view === 'standby') return 'standby';
      if (view === 'themes') return 'themes';
      return 'dashboard';
    } catch {
      return 'dashboard';
    }
  });

  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<WorkLink | null>(null);
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [alarmModalOpen, setAlarmModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [audioModalOpen, setAudioModalOpen] = useState(false);
  const [audioTab, setAudioTab] = useState<AudioSourceTab>('ambient');
  const [isAmbientPlaying, setIsAmbientPlaying] = useState(false);
  const [audioFileUrl, setAudioFileUrl] = useState<string | null>(null);
  const [audioFileName, setAudioFileName] = useState<string | null>(null);
  const [isFilePlaying, setIsFilePlaying] = useState(false);
  const [audioFileLoop, setAudioFileLoop] = useState(true);
  const [audioVolume, setAudioVolume] = useState<number>(() => {
    try {
      const v = Number(localStorage.getItem(STORAGE_KEYS.audioVolume));
      return Number.isFinite(v) && v >= 0 && v <= 1 ? v : 0.45;
    } catch {
      return 0.45;
    }
  });
  const [radioUrl, setRadioUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.radioUrl) ?? '';
    } catch {
      return '';
    }
  });
  const [radioStatus, setRadioStatus] = useState<RadioStatus>('idle');
  const [radioStations, setRadioStations] = useState<RadioStation[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.radioStations);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [ringingAlarm, setRingingAlarm] = useState<AlarmItem | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  const filterInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const brandInputRef = useRef<HTMLInputElement>(null);
  const directoryRef = useRef<HTMLDivElement>(null);
  const audioElRef = useRef<HTMLAudioElement>(null);
  const radioElRef = useRef<HTMLAudioElement>(null);
  const lastFiredKeyRef = useRef<string>('');
  const toastTimerRef = useRef<number | null>(null);

  const activeTheme = useMemo(() => {
    if (!activeThemeId) return SYSTEM_FALLBACK_THEME;
    return themes.find((t) => t.id === activeThemeId) ?? SYSTEM_FALLBACK_THEME;
  }, [themes, activeThemeId]);

  const notify = useCallback((msg: string) => {
    setStatusMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setStatusMsg((cur) => (cur === msg ? null : cur));
    }, 2800);
  }, []);

  const tick = useCallback(
    (kind: 'tick' | 'page' | 'confirm' = 'tick') => {
      playUiTick(kind, soundEnabled);
    },
    [soundEnabled],
  );

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    applyThemeToDocument(activeTheme);
    ambientSynth.setTheme(activeTheme.id);
  }, [activeTheme]);

  useEffect(() => {
    ambientSynth.setVolume(audioVolume);
    if (audioElRef.current) audioElRef.current.volume = audioVolume;
    if (radioElRef.current) radioElRef.current.volume = audioVolume;
    try {
      localStorage.setItem(STORAGE_KEYS.audioVolume, String(audioVolume));
    } catch {
      // ignore
    }
  }, [audioVolume]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.radioUrl, radioUrl);
    } catch {
      // ignore
    }
  }, [radioUrl]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.radioStations, JSON.stringify(radioStations));
    } catch {
      // ignore
    }
  }, [radioStations]);

  useEffect(() => {
    return () => {
      ambientSynth.stop();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioFileUrl) URL.revokeObjectURL(audioFileUrl);
    };
  }, [audioFileUrl]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.themes, JSON.stringify(themes));
    } catch {
      // ignore
    }
  }, [themes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.activeThemeId, activeThemeId ?? '');
    } catch {
      // ignore
    }
  }, [activeThemeId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.clockFormat, String(use12h));
    } catch {
      // ignore
    }
  }, [use12h]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.soundEnabled, String(soundEnabled));
    } catch {
      // ignore
    }
  }, [soundEnabled]);

  useEffect(() => {
    document.title = `${brandName} — GRiD Console`;
    try {
      localStorage.setItem(STORAGE_KEYS.brand, brandName);
    } catch {
      // ignore
    }
  }, [brandName]);

  useEffect(() => {
    if (editingBrand) {
      brandInputRef.current?.focus();
      brandInputRef.current?.select();
    }
  }, [editingBrand]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(baseCategories));
    } catch {
      // ignore
    }
  }, [baseCategories]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.links, JSON.stringify(links));
    } catch {
      // ignore
    }
  }, [links]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.notes, notes);
    } catch {
      // ignore
    }
  }, [notes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.alarms, JSON.stringify(alarms));
    } catch {
      // ignore
    }
  }, [alarms]);

  useEffect(() => {
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const cur = `${hh}:${mm}`;
    const key = `${now.toDateString()}_${cur}`;
    if (lastFiredKeyRef.current === key) return;
    const match = alarms.find((a) => a.enabled && a.time === cur);
    if (match) {
      lastFiredKeyRef.current = key;
      setRingingAlarm(match);
      playAlarmChime();
    }
  }, [now, alarms]);

  useEffect(() => {
    if (!ringingAlarm) return;
    const t = window.setInterval(playAlarmChime, 2400);
    return () => window.clearInterval(t);
  }, [ringingAlarm]);

  const categories = useMemo(() => {
    const set = new Set<string>(baseCategories);
    links.forEach((l) => set.add(l.category));
    return Array.from(set);
  }, [baseCategories, links]);

  const favoriteCount = useMemo(() => links.filter((l) => l.favorite).length, [links]);
  const favPct = links.length > 0 ? Math.round((favoriteCount / links.length) * 100) : 0;
  const filledBars = Math.round((favPct / 100) * 12);
  const asciiBar = `[${'█'.repeat(filledBars)}${'░'.repeat(12 - filledBars)}]`;

  const filteredLinks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return links.filter((l) => {
      if (selectedCategory === 'Favoritos' && !l.favorite) return false;
      if (
        selectedCategory !== 'Todas' &&
        selectedCategory !== 'Favoritos' &&
        l.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) ||
        l.url.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q) ||
        (l.tag && l.tag.toLowerCase().includes(q))
      );
    });
  }, [links, query, selectedCategory]);

  const selectedLink = useMemo(() => {
    if (filteredLinks.length === 0) return null;
    return filteredLinks.find((l) => l.id === selectedId) ?? filteredLinks[0];
  }, [filteredLinks, selectedId]);

  const selectedIndex = selectedLink
    ? filteredLinks.findIndex((l) => l.id === selectedLink.id) + 1
    : 0;

  const nextAlarmLabel = useMemo(() => {
    const active = alarms.filter((a) => a.enabled).sort((a, b) => a.time.localeCompare(b.time));
    if (!active.length) return null;
    const cur = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return (active.find((a) => a.time > cur) ?? active[0]).time;
  }, [alarms, now]);

  const scrollSelectedIntoView = useCallback(() => {
    window.requestAnimationFrame(() => {
      const node = directoryRef.current?.querySelector('.dir-row.selected');
      if (node) node.scrollIntoView({ block: 'nearest' });
    });
  }, []);

  const handleOpenSelected = useCallback(() => {
    if (!selectedLink) return;
    tick('confirm');
    window.open(selectedLink.url, '_blank', 'noopener,noreferrer');
    notify(`Abrindo "${selectedLink.title}"`);
  }, [selectedLink, tick, notify]);

  const handleToggleFavorite = useCallback(
    (link: WorkLink) => {
      tick('confirm');
      setLinks((prev) =>
        prev.map((item) => (item.id === link.id ? { ...item, favorite: !item.favorite } : item)),
      );
      notify(`"${link.title}" ${!link.favorite ? 'fixado como favorito' : 'removido dos favoritos'}`);
    },
    [tick, notify],
  );

  const handleCopyUrl = useCallback(() => {
    if (!selectedLink) return;
    tick('confirm');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(selectedLink.url)
        .then(() => notify('URL copiada'))
        .catch(() => notify(selectedLink.url));
    } else {
      notify(selectedLink.url);
    }
  }, [selectedLink, tick, notify]);

  const handleDeleteSelected = useCallback(() => {
    if (!selectedLink) return;
    const idx = filteredLinks.findIndex((l) => l.id === selectedLink.id);
    const remaining = filteredLinks.filter((l) => l.id !== selectedLink.id);
    const nextItem = remaining[Math.min(idx, remaining.length - 1)];
    tick('page');
    setLinks((prev) => prev.filter((item) => item.id !== selectedLink.id));
    setSelectedId(nextItem?.id ?? null);
    notify(`"${selectedLink.title}" removido`);
  }, [selectedLink, filteredLinks, tick, notify]);

  const handleSaveLink = (data: Omit<WorkLink, 'id'>, existingId?: string) => {
    setBaseCategories((prev) => (prev.includes(data.category) ? prev : [...prev, data.category]));
    if (existingId) {
      setLinks((prev) => prev.map((item) => (item.id === existingId ? { ...data, id: existingId } : item)));
      setSelectedId(existingId);
      notify(`"${data.title}" atualizado`);
    } else {
      const id = `link_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setLinks((prev) => [...prev, { ...data, id }]);
      setSelectedId(id);
      notify(`"${data.title}" adicionado`);
    }
    tick('confirm');
  };

  const handleCommitBrand = () => {
    const cleaned = brandDraft.trim();
    if (cleaned) setBrandName(cleaned);
    else setBrandDraft(brandName);
    setEditingBrand(false);
  };

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) playUiTick('confirm', true);
      notify(`Som eletrônico: ${next ? 'ON' : 'OFF'}`);
      return next;
    });
  }, [notify]);

  const handleLoadTheme = (cartridge: ThemeCartridge) => {
    setThemes((prev) => {
      const exists = prev.some((t) => t.id === cartridge.id);
      if (exists) {
        return prev.map((t) => (t.id === cartridge.id ? cartridge : t));
      }
      return [...prev, cartridge];
    });
    setActiveThemeId(cartridge.id);
  };

  const handleUpdateTheme = (updated: ThemeCartridge) => {
    setThemes((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  const handleEjectTheme = (id: string) => {
    const target = themes.find((t) => t.id === id);
    const remaining = themes.filter((t) => t.id !== id);
    setThemes(remaining);
    if (activeThemeId === id) {
      setActiveThemeId(remaining[0]?.id ?? null);
    }
    if (target) {
      notify(`Tema "${target.name}" ejetado`);
    }
  };

  const handleRestoreDefaultThemes = () => {
    setThemes(DEFAULT_THEMES);
    setActiveThemeId(DEFAULT_THEMES[0].id);
    notify('5 cartuchos padrão restaurados');
  };

  const handleExport = useCallback(() => {
    const payload: BackupPayload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      brandName,
      categories,
      links,
      notes,
      theme: activeTheme.effects.paperGrain ? 'light' : 'dark',
      alarms,
      themes,
      activeThemeId,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `amberdeck-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    tick('confirm');
    notify('Backup JSON exportado');
  }, [brandName, categories, links, notes, activeTheme, alarms, themes, activeThemeId, tick, notify]);

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<BackupPayload>;
        if (!Array.isArray(parsed.links)) throw new Error('Invalid');
        setLinks(parsed.links);
        setBaseCategories(
          Array.isArray(parsed.categories)
            ? parsed.categories
            : Array.from(new Set(parsed.links.map((l) => l.category))),
        );
        if (typeof parsed.brandName === 'string' && parsed.brandName.trim()) {
          setBrandName(parsed.brandName.trim());
        }
        if (typeof parsed.notes === 'string') setNotes(parsed.notes);
        if (Array.isArray(parsed.alarms)) setAlarms(parsed.alarms);
        if (Array.isArray(parsed.themes)) {
          setThemes(parsed.themes);
          setActiveThemeId(parsed.activeThemeId ?? parsed.themes[0]?.id ?? null);
        }
        setSelectedId(null);
        tick('confirm');
        notify(`Importados ${parsed.links.length} registros`);
      } catch {
        notify('Erro: arquivo JSON inválido');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleRestoreDefaults = () => {
    setBaseCategories(DEFAULT_CATEGORIES);
    setLinks(DEFAULT_LINKS);
    setSelectedCategory('Todas');
    setQuery('');
    setSelectedId(null);
    setHelpModalOpen(false);
    tick('page');
    notify('Registros padrão restaurados');
  };

  const handleAddAlarm = (time: string, label: string) => {
    setAlarms((prev) => [
      ...prev,
      { id: `alm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, time, label, enabled: true },
    ]);
    tick('confirm');
    notify(`Alarme ${time} ativado`);
  };

  const handleSnoozeAlarm = () => {
    if (!ringingAlarm) return;
    const target = new Date(Date.now() + 5 * 60 * 1000);
    const sTime = `${String(target.getHours()).padStart(2, '0')}:${String(target.getMinutes()).padStart(2, '0')}`;
    setAlarms((prev) => [
      ...prev,
      {
        id: `alm_snz_${Date.now()}`,
        time: sTime,
        label: `${ringingAlarm.label} (soneca)`,
        enabled: true,
      },
    ]);
    setRingingAlarm(null);
    notify(`Soneca definida para ${sTime}`);
  };

  const stopRadioElement = useCallback(() => {
    const r = radioElRef.current;
    if (r) {
      r.pause();
    }
    setRadioStatus((cur) => (cur === 'playing' || cur === 'loading' ? 'paused' : cur));
  }, []);

  const handleToggleAmbient = useCallback(() => {
    if (isAmbientPlaying) {
      ambientSynth.stop();
      setIsAmbientPlaying(false);
      notify('Trilha ambiente pausada');
    } else {
      if (audioElRef.current && !audioElRef.current.paused) {
        audioElRef.current.pause();
        setIsFilePlaying(false);
      }
      stopRadioElement();
      ambientSynth.setVolume(audioVolume);
      ambientSynth.start(activeTheme.id);
      setIsAmbientPlaying(true);
      notify(`Trilha ambiente: ${activeTheme.name}`);
    }
    tick('confirm');
  }, [isAmbientPlaying, audioVolume, activeTheme.id, activeTheme.name, stopRadioElement, notify, tick]);

  const handleSelectAudioFile = useCallback(
    (file: File) => {
      if (isAmbientPlaying) {
        ambientSynth.stop();
        setIsAmbientPlaying(false);
      }
      stopRadioElement();
      if (audioFileUrl) URL.revokeObjectURL(audioFileUrl);
      const url = URL.createObjectURL(file);
      setAudioFileUrl(url);
      setAudioFileName(file.name);
      window.setTimeout(() => {
        const el = audioElRef.current;
        if (!el) return;
        el.volume = audioVolume;
        el.loop = audioFileLoop;
        el.play()
          .then(() => setIsFilePlaying(true))
          .catch(() => setIsFilePlaying(false));
      }, 40);
      tick('confirm');
      notify(`Faixa carregada: ${file.name}`);
    },
    [isAmbientPlaying, audioFileUrl, audioVolume, audioFileLoop, stopRadioElement, notify, tick],
  );

  const handleToggleFilePlay = useCallback(() => {
    const el = audioElRef.current;
    if (!el || !audioFileUrl) return;
    if (el.paused) {
      if (isAmbientPlaying) {
        ambientSynth.stop();
        setIsAmbientPlaying(false);
      }
      stopRadioElement();
      el.play()
        .then(() => setIsFilePlaying(true))
        .catch(() => {});
    } else {
      el.pause();
      setIsFilePlaying(false);
    }
    tick('tick');
  }, [audioFileUrl, isAmbientPlaying, stopRadioElement, tick]);

  const handleConnectRadio = useCallback(
    (url: string) => {
      if (isAmbientPlaying) {
        ambientSynth.stop();
        setIsAmbientPlaying(false);
      }
      if (audioElRef.current && !audioElRef.current.paused) {
        audioElRef.current.pause();
        setIsFilePlaying(false);
      }
      setRadioUrl(url);
      setRadioStatus('loading');
      window.setTimeout(() => {
        const r = radioElRef.current;
        if (!r) return;
        r.src = url;
        r.volume = audioVolume;
        r.play()
          .then(() => {
            setRadioStatus('playing');
            notify('Webradio conectada');
          })
          .catch(() => {
            setRadioStatus('error');
            notify('Erro ao conectar na webradio');
          });
      }, 40);
    },
    [isAmbientPlaying, audioVolume, notify],
  );

  const handleToggleRadioPlay = useCallback(() => {
    const r = radioElRef.current;
    if (!r || !radioUrl) return;
    if (r.paused) {
      if (isAmbientPlaying) {
        ambientSynth.stop();
        setIsAmbientPlaying(false);
      }
      if (audioElRef.current && !audioElRef.current.paused) {
        audioElRef.current.pause();
        setIsFilePlaying(false);
      }
      setRadioStatus('loading');
      if (!r.src) r.src = radioUrl;
      r.volume = audioVolume;
      r.play()
        .then(() => setRadioStatus('playing'))
        .catch(() => setRadioStatus('error'));
    } else {
      r.pause();
      setRadioStatus('paused');
    }
    tick('tick');
  }, [radioUrl, isAmbientPlaying, audioVolume, tick]);

  const handleClearRadio = useCallback(() => {
    const r = radioElRef.current;
    if (r) {
      r.pause();
      r.removeAttribute('src');
      r.load();
    }
    setRadioUrl('');
    setRadioStatus('idle');
    notify('Webradio removida');
  }, [notify]);

  const handleLoadM3uStations = useCallback(
    (stations: RadioStation[], fileName: string) => {
      setRadioStations(stations);
      if (stations.length > 0) {
        handleConnectRadio(stations[0].url);
        notify(`${stations.length} estações carregadas de ${fileName}`);
      }
    },
    [handleConnectRadio, notify],
  );

  const handleClearM3uStations = useCallback(() => {
    setRadioStations([]);
    notify('Lista M3U limpa');
  }, [notify]);

  const handleEjectAudioFile = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
    if (audioFileUrl) URL.revokeObjectURL(audioFileUrl);
    setAudioFileUrl(null);
    setAudioFileName(null);
    setIsFilePlaying(false);
    tick('page');
    notify('Cartucho de áudio ejetado');
  }, [audioFileUrl, notify, tick]);

  useEffect(() => {
    const anyModal =
      linkModalOpen || notesModalOpen || alarmModalOpen || helpModalOpen || audioModalOpen || Boolean(ringingAlarm);

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Escape') {
        if (ringingAlarm) return;
        if (linkModalOpen) { setLinkModalOpen(false); tick('tick'); return; }
        if (notesModalOpen) { setNotesModalOpen(false); tick('tick'); return; }
        if (alarmModalOpen) { setAlarmModalOpen(false); tick('tick'); return; }
        if (audioModalOpen) { setAudioModalOpen(false); tick('tick'); return; }
        if (helpModalOpen) { setHelpModalOpen(false); tick('tick'); return; }
        if (viewMode === 'standby' || viewMode === 'themes') { setViewMode('dashboard'); tick('page'); return; }
        if (document.activeElement === filterInputRef.current) {
          setQuery('');
          filterInputRef.current?.blur();
        }
        return;
      }

      if (e.key === 'F2') { e.preventDefault(); setNotesModalOpen((v) => !v); tick('page'); return; }
      if (e.key === 'F3') { e.preventDefault(); setAlarmModalOpen((v) => !v); tick('page'); return; }
      if (e.key === 'F4') { e.preventDefault(); setViewMode((v) => (v === 'standby' ? 'dashboard' : 'standby')); tick('page'); return; }
      if (e.key === 'F5') { e.preventDefault(); handleExport(); return; }
      if (e.key === 'F6') { e.preventDefault(); setViewMode((v) => (v === 'themes' ? 'dashboard' : 'themes')); tick('page'); return; }
      if (e.key === 'F7') { e.preventDefault(); handleToggleSound(); return; }
      if (e.key === 'F8') { e.preventDefault(); setAudioModalOpen((v) => !v); tick('page'); return; }

      if (isTyping || anyModal || viewMode !== 'dashboard') return;

      const curIdx = selectedLink ? filteredLinks.findIndex((l) => l.id === selectedLink.id) : -1;

      if (e.key === 'ArrowDown' && filteredLinks.length > 0) {
        e.preventDefault();
        const next = filteredLinks[Math.min(curIdx + 1, filteredLinks.length - 1)];
        if (next.id !== selectedLink?.id) tick('tick');
        setSelectedId(next.id);
        scrollSelectedIntoView();
      } else if (e.key === 'ArrowUp' && filteredLinks.length > 0) {
        e.preventDefault();
        const prev = filteredLinks[Math.max(curIdx - 1, 0)];
        if (prev.id !== selectedLink?.id) tick('tick');
        setSelectedId(prev.id);
        scrollSelectedIntoView();
      } else if (e.key === 'Home' && filteredLinks.length > 0) {
        e.preventDefault();
        if (filteredLinks[0].id !== selectedLink?.id) tick('tick');
        setSelectedId(filteredLinks[0].id);
        scrollSelectedIntoView();
      } else if (e.key === 'End' && filteredLinks.length > 0) {
        e.preventDefault();
        const last = filteredLinks[filteredLinks.length - 1];
        if (last.id !== selectedLink?.id) tick('tick');
        setSelectedId(last.id);
        scrollSelectedIntoView();
      } else if (e.key === 'Enter' && tag !== 'BUTTON') {
        e.preventDefault();
        handleOpenSelected();
      } else if (e.key === '/') {
        e.preventDefault();
        filterInputRef.current?.focus();
      } else if (e.key === '?') {
        e.preventDefault();
        setHelpModalOpen(true);
        tick('page');
      } else if ((e.key === 'f' || e.key === 'F') && selectedLink) {
        e.preventDefault();
        handleToggleFavorite(selectedLink);
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setEditingLink(null);
        setLinkModalOpen(true);
        tick('page');
      } else if ((e.key === 'e' || e.key === 'E') && selectedLink) {
        e.preventDefault();
        setEditingLink(selectedLink);
        setLinkModalOpen(true);
        tick('page');
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        handleCopyUrl();
      } else if (e.key === 'Delete') {
        e.preventDefault();
        handleDeleteSelected();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    linkModalOpen,
    notesModalOpen,
    alarmModalOpen,
    helpModalOpen,
    audioModalOpen,
    ringingAlarm,
    viewMode,
    filteredLinks,
    selectedLink,
    tick,
    scrollSelectedIntoView,
    handleOpenSelected,
    handleToggleFavorite,
    handleCopyUrl,
    handleDeleteSelected,
    handleExport,
    handleToggleSound,
  ]);

  const modals = (
    <>
      <LinkModal
        isOpen={linkModalOpen}
        editingLink={editingLink}
        defaultCategory={
          selectedCategory !== 'Todas' && selectedCategory !== 'Favoritos'
            ? selectedCategory
            : undefined
        }
        categories={categories}
        onClose={() => {
          setLinkModalOpen(false);
          tick('tick');
        }}
        onSave={handleSaveLink}
      />

      <QuickNotes
        isOpen={notesModalOpen}
        notes={notes}
        onChange={setNotes}
        onClose={() => {
          setNotesModalOpen(false);
          tick('tick');
        }}
        onNotify={notify}
      />

      <AlarmModal
        isOpen={alarmModalOpen}
        alarms={alarms}
        onClose={() => {
          setAlarmModalOpen(false);
          tick('tick');
        }}
        onAdd={handleAddAlarm}
        onToggle={(id) => {
          setAlarms((prev) => prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)));
          tick('tick');
        }}
        onDelete={(id) => {
          setAlarms((prev) => prev.filter((a) => a.id !== id));
          tick('page');
          notify('Alarme removido');
        }}
        onTestSound={playAlarmChime}
      />

      <audio
        ref={audioElRef}
        src={audioFileUrl ?? undefined}
        loop={audioFileLoop}
        onEnded={() => setIsFilePlaying(false)}
        style={{ display: 'none' }}
      />

      <audio
        ref={radioElRef}
        preload="none"
        onPlaying={() => setRadioStatus('playing')}
        onPause={() => setRadioStatus((cur) => (cur === 'playing' ? 'paused' : cur))}
        onError={() => setRadioStatus((cur) => (cur === 'idle' ? 'idle' : 'error'))}
        style={{ display: 'none' }}
      />

      <AudioModal
        isOpen={audioModalOpen}
        activeThemeId={activeTheme.id}
        sourceTab={audioTab}
        isAmbientPlaying={isAmbientPlaying}
        isFilePlaying={isFilePlaying}
        fileName={audioFileName}
        fileLoop={audioFileLoop}
        radioUrl={radioUrl}
        radioStatus={radioStatus}
        radioStations={radioStations}
        volume={audioVolume}
        onChangeTab={setAudioTab}
        onToggleAmbient={handleToggleAmbient}
        onSelectFile={handleSelectAudioFile}
        onToggleFilePlay={handleToggleFilePlay}
        onToggleFileLoop={() => {
          setAudioFileLoop((v) => !v);
          tick('tick');
        }}
        onEjectFile={handleEjectAudioFile}
        onConnectRadio={handleConnectRadio}
        onLoadM3uStations={handleLoadM3uStations}
        onClearM3uStations={handleClearM3uStations}
        onToggleRadioPlay={handleToggleRadioPlay}
        onClearRadio={handleClearRadio}
        onChangeVolume={setAudioVolume}
        onClose={() => {
          setAudioModalOpen(false);
          tick('tick');
        }}
        onTick={tick}
        onNotify={notify}
      />

      {ringingAlarm && (
        <div className="modal-backdrop" role="alertdialog" aria-modal="true" aria-label="Alarme tocando">
          <div className="modal-box">
            <div className="modal-head">
              <span>ALERTA SONORO</span>
            </div>
            <div className="modal-body alarm-ring-display">
              <div className="alarm-ring-clock">{ringingAlarm.time}</div>
              <div style={{ fontSize: 15, color: 'var(--fg)' }}>{ringingAlarm.label}</div>
            </div>
            <div className="modal-foot" style={{ justifyContent: 'center' }}>
              <button type="button" className="cmd-btn" onClick={handleSnoozeAlarm}>
                SONECA +5M
              </button>
              <button type="button" className="cmd-btn primary" onClick={() => setRingingAlarm(null)}>
                DESLIGAR
              </button>
            </div>
          </div>
        </div>
      )}

      {helpModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setHelpModalOpen(false);
            tick('tick');
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Ajuda e atalhos"
        >
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <span>CODE-? — ATALHOS DO TERMINAL</span>
              <button
                type="button"
                className="modal-close"
                onClick={() => {
                  setHelpModalOpen(false);
                  tick('tick');
                }}
              >
                X
              </button>
            </div>
            <div className="modal-body">
              <div className="help-grid">
                <span className="help-key">↑ / ↓</span><span>Navegar pelos links da lista</span>
                <span className="help-key">HOME / END</span><span>Ir para o primeiro / último item</span>
                <span className="help-key">ENTER</span><span>Abrir o link selecionado em nova aba</span>
                <span className="help-key">/</span><span>Focar o campo FILTER&gt;</span>
                <span className="help-key">F</span><span>Alternar favorito (ON/OFF)</span>
                <span className="help-key">N</span><span>Adicionar novo link</span>
                <span className="help-key">E</span><span>Editar o link selecionado</span>
                <span className="help-key">C</span><span>Copiar URL do link selecionado</span>
                <span className="help-key">DEL</span><span>Remover o link selecionado</span>
                <span className="help-key">F2</span><span>Abrir buffer de notas rápidas</span>
                <span className="help-key">F3</span><span>Abrir despertador / alarmes</span>
                <span className="help-key">F4</span><span>Alternar tela de descanso (Standby)</span>
                <span className="help-key">F5</span><span>Exportar backup JSON</span>
                <span className="help-key">F6</span><span>Abrir página de temas (carregar / ejetar / editar)</span>
                <span className="help-key">F7</span><span>Ligar / desligar som sutil eletrônico (SFX)</span>
                <span className="help-key">F8</span><span>Abrir Soundtrack Deck (ambiente / arquivo / webradio)</span>
                <span className="help-key">ESC</span><span>Fechar janela modal ou voltar</span>
              </div>
              <div
                style={{
                  borderTop: '1px solid var(--line-soft)',
                  paddingTop: 10,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  flexWrap: 'wrap',
                  fontSize: 12,
                  color: 'var(--fg-muted)',
                }}
              >
                <span>Cartuchos externos em themes/*.theme.json</span>
                <button type="button" className="cmd-btn" onClick={handleRestoreDefaults}>
                  RESTAURAR LINKS
                </button>
              </div>
            </div>
            <div className="modal-foot">
              <button
                type="button"
                className="cmd-btn primary"
                onClick={() => {
                  setHelpModalOpen(false);
                  tick('tick');
                }}
              >
                ENTENDI
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (viewMode === 'themes') {
    return (
      <>
        <ThemesPage
          brandName={brandName}
          themes={themes}
          activeThemeId={activeThemeId}
          onSelectTheme={(id) => setActiveThemeId(id)}
          onUpdateTheme={handleUpdateTheme}
          onLoadTheme={handleLoadTheme}
          onEjectTheme={handleEjectTheme}
          onRestoreDefaults={handleRestoreDefaultThemes}
          onExit={() => {
            setViewMode('dashboard');
            tick('page');
          }}
          onNotify={notify}
          onTick={tick}
        />
        {modals}
      </>
    );
  }

  if (viewMode === 'standby') {
    return (
      <>
        <StandbyScreen
          now={now}
          brandName={brandName}
          activeThemeName={activeTheme.name}
          linksCount={links.length}
          favoriteCount={favoriteCount}
          isAudioPlaying={isAmbientPlaying || isFilePlaying || radioStatus === 'playing'}
          onOpenAlarms={() => {
            setAlarmModalOpen(true);
            tick('page');
          }}
          onOpenThemes={() => {
            setViewMode('themes');
            tick('page');
          }}
          onOpenAudio={() => {
            setAudioModalOpen(true);
            tick('page');
          }}
          onExit={() => {
            setViewMode('dashboard');
            tick('page');
          }}
        />
        {modals}
      </>
    );
  }

  return (
    <>
      <main className="grid-screen" aria-label="AmberDeck GRiD Console">
        <header className="top-bar">
          <div className="top-left">
            <span className="grid-date">{formatGridDate(now)}</span>
            <span className="top-sep">|</span>
            {editingBrand ? (
              <input
                ref={brandInputRef}
                type="text"
                className="brand-input"
                value={brandDraft}
                maxLength={32}
                aria-label="Editar nome do painel"
                onChange={(e) => setBrandDraft(e.target.value)}
                onBlur={handleCommitBrand}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCommitBrand();
                  if (e.key === 'Escape') {
                    setBrandDraft(brandName);
                    setEditingBrand(false);
                  }
                }}
              />
            ) : (
              <button
                type="button"
                className="brand-btn"
                title="Clique para editar o nome do painel"
                onClick={() => {
                  setBrandDraft(brandName);
                  setEditingBrand(true);
                }}
              >
                {brandName.toUpperCase()}
              </button>
            )}
          </div>

          <div className="top-right">
            {nextAlarmLabel && (
              <button
                type="button"
                className="alarm-badge"
                title="Gerenciar alarmes"
                onClick={() => {
                  setAlarmModalOpen(true);
                  tick('page');
                }}
              >
                ALM {nextAlarmLabel}
              </button>
            )}
            <button
              type="button"
              className="grid-clock"
              title="Clique para alternar 12h / 24h"
              onClick={() => {
                setUse12h((v) => !v);
                tick('tick');
              }}
            >
              {formatClock(now, use12h)}
            </button>
          </div>
        </header>

        <section className="filter-strip" aria-label="Filtros e categorias">
          <nav className="cat-tabs" aria-label="Categorias">
            <button
              type="button"
              className={`cat-tab ${selectedCategory === 'Todas' ? 'active' : ''}`}
              onClick={() => {
                if (selectedCategory !== 'Todas') tick('page');
                setSelectedCategory('Todas');
                setSelectedId(null);
              }}
            >
              Todas ({links.length})
            </button>
            <button
              type="button"
              className={`cat-tab ${selectedCategory === 'Favoritos' ? 'active' : ''}`}
              onClick={() => {
                if (selectedCategory !== 'Favoritos') tick('page');
                setSelectedCategory('Favoritos');
                setSelectedId(null);
              }}
            >
              ★ Fav ({favoriteCount})
            </button>
            {categories.map((cat) => {
              const count = links.filter((l) => l.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  className={`cat-tab ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => {
                    if (selectedCategory !== cat) tick('page');
                    setSelectedCategory(cat);
                    setSelectedId(null);
                  }}
                >
                  {CATEGORY_SHORT[cat] ?? cat} ({count})
                </button>
              );
            })}
          </nav>

          <label className="filter-input-wrap">
            <span className="filter-prompt">FILTER&gt;</span>
            <input
              ref={filterInputRef}
              type="text"
              className="filter-input"
              placeholder="buscar... (/)"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedId(null);
              }}
              aria-label="Filtrar ferramentas"
            />
            {query && (
              <button
                type="button"
                className="inline-clear"
                onClick={() => {
                  setQuery('');
                  filterInputRef.current?.focus();
                }}
              >
                CLR
              </button>
            )}
          </label>
        </section>

        <section
          ref={directoryRef}
          className="directory"
          tabIndex={0}
          role="listbox"
          aria-label="Lista de ferramentas"
        >
          {filteredLinks.length === 0 ? (
            <div className="dir-empty">
              <div>NO ENTRIES FOUND FOR &quot;{query || selectedCategory}&quot;</div>
              <button
                type="button"
                className="cmd-btn primary"
                onClick={() => {
                  setEditingLink(null);
                  setLinkModalOpen(true);
                  tick('page');
                }}
              >
                [N] ADICIONAR REGISTRO
              </button>
            </div>
          ) : (
            filteredLinks.map((link, idx) => {
              const isSelected = selectedLink?.id === link.id;
              return (
                <div
                  key={link.id}
                  className={`dir-row ${isSelected ? 'selected' : ''}`}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    if (selectedLink?.id !== link.id) tick('tick');
                    setSelectedId(link.id);
                  }}
                  onDoubleClick={() => {
                    setSelectedId(link.id);
                    tick('confirm');
                    window.open(link.url, '_blank', 'noopener,noreferrer');
                    notify(`Abrindo "${link.title}"`);
                  }}
                >
                  <span className="dir-idx">{String(idx + 1).padStart(2, '0')}</span>
                  <span className="dir-title-wrap">
                    <span className="dir-fav">{link.favorite ? '★' : '·'}</span>
                    <span className="dir-title">{link.title}</span>
                  </span>
                  <span className="dir-kind">{CATEGORY_SHORT[link.category] ?? link.category}</span>
                </div>
              );
            })
          )}
        </section>

        <section className="inspector" aria-label="Detalhes do item selecionado">
          <div className="inspector-fields">
            <span className="insp-label">Device</span>
            <span className="insp-val">{selectedLink ? extractDomain(selectedLink.url) : '—'}</span>

            <span className="insp-label">Subject</span>
            <span className="insp-val">{selectedLink ? selectedLink.category : selectedCategory}</span>

            <span className="insp-label">Title</span>
            <div className="insp-title-box">
              <span className="insp-title-text">{selectedLink ? selectedLink.title : '—'}</span>
              <button
                type="button"
                className={`grid-toggle ${selectedLink?.favorite ? 'on' : ''}`}
                disabled={!selectedLink}
                onClick={() => selectedLink && handleToggleFavorite(selectedLink)}
                title="Alternar favorito [F]"
              >
                {selectedLink?.favorite ? 'FAV ON' : 'FAV OFF'}
              </button>
            </div>

            <span className="insp-label">Kind</span>
            <span className="insp-val insp-inline-meta">
              {selectedLink ? (selectedLink.tag ? `${selectedLink.tag} · HTTPS` : 'Link · HTTPS') : '—'}
            </span>

            <span className="insp-label">Action</span>
            <div className="insp-actions">
              <button
                type="button"
                className="cmd-btn primary"
                disabled={!selectedLink}
                onClick={handleOpenSelected}
              >
                [ENTER] ABRIR
              </button>
              <button
                type="button"
                className="cmd-btn"
                disabled={!selectedLink}
                onClick={() => {
                  if (!selectedLink) return;
                  setEditingLink(selectedLink);
                  setLinkModalOpen(true);
                  tick('page');
                }}
              >
                [E] EDITAR
              </button>
              <button
                type="button"
                className="cmd-btn"
                disabled={!selectedLink}
                onClick={handleCopyUrl}
              >
                [C] COPIAR URL
              </button>
              <button
                type="button"
                className="cmd-btn"
                disabled={!selectedLink}
                onClick={handleDeleteSelected}
              >
                [DEL] EXCLUIR
              </button>
            </div>
          </div>

          <aside className="inspector-stats" aria-label="Resumo do diretório">
            <div>
              <div className="stat-line">
                <span>ENTRIES</span>
                <strong>{links.length}</strong>
              </div>
              <div className="stat-line">
                <span>VISIBLE</span>
                <strong>{filteredLinks.length}</strong>
              </div>
              <div className="stat-line">
                <span>INDEX</span>
                <strong>
                  {String(selectedIndex).padStart(2, '0')}/{String(filteredLinks.length).padStart(2, '0')}
                </strong>
              </div>
            </div>
            <div>
              <div className="stat-line">
                <span>FAVORITES</span>
                <strong>{favPct}%</strong>
              </div>
              <div className="ascii-bar">{asciiBar}</div>
            </div>
          </aside>
        </section>

        <nav className="fkey-bar" aria-label="Comandos rápidos">
          <div className="fkey-group">
            <button
              type="button"
              className="fkey-btn"
              onClick={() => {
                setEditingLink(null);
                setLinkModalOpen(true);
                tick('page');
              }}
            >
              [N] NOVO
            </button>
            <button
              type="button"
              className="fkey-btn"
              onClick={() => {
                setNotesModalOpen(true);
                tick('page');
              }}
            >
              [F2] NOTAS
            </button>
            <button
              type="button"
              className="fkey-btn"
              onClick={() => {
                setAlarmModalOpen(true);
                tick('page');
              }}
            >
              [F3] ALARME
            </button>
            <button
              type="button"
              className="fkey-btn"
              onClick={() => {
                setViewMode('standby');
                tick('page');
              }}
            >
              [F4] DESCANSO
            </button>
            <button type="button" className="fkey-btn" onClick={handleExport}>
              [F5] EXPORTAR
            </button>
            <button type="button" className="fkey-btn" onClick={() => fileInputRef.current?.click()}>
              IMPORTAR
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImport}
              style={{ display: 'none' }}
            />
          </div>

          <div className="fkey-group">
            <button
              type="button"
              className={`fkey-btn ${isAmbientPlaying || isFilePlaying || radioStatus === 'playing' ? 'active' : ''}`}
              onClick={() => {
                setAudioModalOpen(true);
                tick('page');
              }}
            >
              {isAmbientPlaying || isFilePlaying || radioStatus === 'playing' ? '[F8] TRILHA ON' : '[F8] TRILHA'}
            </button>
            <button
              type="button"
              className={`fkey-btn ${soundEnabled ? 'active' : ''}`}
              onClick={handleToggleSound}
            >
              {soundEnabled ? '[F7] SOM ON' : '[F7] SOM OFF'}
            </button>
            <button
              type="button"
              className="fkey-btn"
              onClick={() => {
                setViewMode('themes');
                tick('page');
              }}
            >
              [F6] TEMAS: {activeTheme.name}
            </button>
            <button
              type="button"
              className="fkey-btn"
              onClick={() => {
                setHelpModalOpen(true);
                tick('page');
              }}
            >
              [?] AJUDA
            </button>
          </div>
        </nav>

        <footer className="status-footer" role="status" aria-live="polite">
          <div>
            {statusMsg ??
              (filteredLinks.length > 0
                ? 'Selecione um link e confirme com ENTER'
                : 'Nenhum registro visível — pressione N para adicionar')}
          </div>
          <div className="status-line-sub">
            Ou pressione ? para ajuda (CODE-?) · [↑↓] Navegar · [/] Filtrar · [F6] Temas
          </div>
        </footer>
      </main>
      {modals}
    </>
  );
};

export default App;
