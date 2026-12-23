import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Bell,
  Clock,
  Download,
  Minus,
  Plus,
  StickyNote,
  Upload,
  X,
} from 'lucide-react';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_LINKS,
  DEFAULT_NOTES,
} from './data/defaultLinks';
import { LinkModal } from './components/LinkModal';
import { QuickNotes } from './components/QuickNotes';
import { StandbyScreen } from './components/StandbyScreen';
import { AlarmModal } from './components/AlarmModal';
import type { AlarmItem, BackupPayload, WorkLink } from './types';

const DEFAULT_BRAND = 'WorkHub Arosh';

const STORAGE_KEYS = {
  links: 'workhub_links_v2',
  categories: 'workhub_categories_v1',
  brand: 'workhub_brand_v1',
  notes: 'workhub_notes_v2',
  theme: 'workhub_theme_v1',
  layout: 'workhub_layout_v1',
  showNotes: 'workhub_show_notes_v1',
  alarms: 'workhub_alarms_v1',
};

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

function playAlarmChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [880, 1174.66, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.22 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.22 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.22);
      osc.stop(ctx.currentTime + i * 0.22 + 0.21);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1000);
  } catch {
    // ignore audio restrictions
  }
}

const CATEGORY_SHORT: Record<string, string> = {
  'Suporte/TRE-CE': 'SU',
  'E-mail e agenda': 'EM',
  'Projetos': 'PR',
  'Design': 'DE',
  'Estudos': 'ES',
  'Ferramentas IA': 'IA',
};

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

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function extractDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

function getShortCode(cat: string): string {
  return CATEGORY_SHORT[cat] ?? cat.slice(0, 2).toUpperCase();
}

function getGreeting(hour: number): string {
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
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
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [showNotes, setShowNotes] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.showNotes);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [viewMode, setViewMode] = useState<'dashboard' | 'standby'>(() => {
    try {
      return new URLSearchParams(window.location.search).get('view') === 'standby'
        ? 'standby'
        : 'dashboard';
    } catch {
      return 'dashboard';
    }
  });
  const [viewLayout, setViewLayout] = useState<'list' | 'grid'>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.layout) === 'grid' ? 'grid' : 'list';
    } catch {
      return 'list';
    }
  });
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<WorkLink | null>(null);
  const [modalDefaultCategory, setModalDefaultCategory] = useState<string | undefined>(undefined);
  const [alarms, setAlarms] = useState<AlarmItem[]>(getInitialAlarms);
  const [alarmModalOpen, setAlarmModalOpen] = useState(false);
  const [ringingAlarm, setRingingAlarm] = useState<AlarmItem | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  const searchRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const brandInputRef = useRef<HTMLInputElement>(null);
  const lastFiredMinuteRef = useRef<string>('');

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.layout, viewLayout);
    } catch {
      // ignore
    }
  }, [viewLayout]);

  useEffect(() => {
    document.title = `${brandName} — Painel de Ferramentas`;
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
      localStorage.setItem(STORAGE_KEYS.alarms, JSON.stringify(alarms));
    } catch {
      // ignore
    }
  }, [alarms]);

  useEffect(() => {
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const currentTime = `${hh}:${mm}`;
    const minuteKey = `${now.toDateString()}_${currentTime}`;
    if (lastFiredMinuteRef.current === minuteKey) return;

    const match = alarms.find((a) => a.enabled && a.time === currentTime);
    if (match) {
      lastFiredMinuteRef.current = minuteKey;
      setRingingAlarm(match);
      playAlarmChime();
    }
  }, [now, alarms]);

  useEffect(() => {
    if (!ringingAlarm) return;
    const chimeTimer = window.setInterval(playAlarmChime, 2200);
    return () => window.clearInterval(chimeTimer);
  }, [ringingAlarm]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#151713' : '#eceee4');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // ignore
    }
  }, [theme]);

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
      localStorage.setItem(STORAGE_KEYS.showNotes, String(showNotes));
    } catch {
      // ignore
    }
  }, [showNotes]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');
      if (e.key === 'Escape' && viewMode === 'standby') {
        setViewMode('dashboard');
        return;
      }
      if (e.key === '/' && !isTyping && viewMode === 'dashboard') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === searchRef.current) {
        setQuery('');
        searchRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 2400);
  };

  const categories = useMemo(() => {
    const set = new Set<string>(baseCategories);
    links.forEach((l) => set.add(l.category));
    return Array.from(set);
  }, [baseCategories, links]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    categories.forEach((cat) => counts.set(cat, 0));
    links.forEach((l) => counts.set(l.category, (counts.get(l.category) ?? 0) + 1));
    return counts;
  }, [categories, links]);

  const maxCategoryCount = useMemo(() => {
    let max = 1;
    categoryCounts.forEach((v) => {
      if (v > max) max = v;
    });
    return max;
  }, [categoryCounts]);

  const favoriteCount = useMemo(
    () => links.filter((l) => l.favorite).length,
    [links],
  );

  const favPct = links.length > 0 ? Math.round((favoriteCount / links.length) * 100) : 0;
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - favPct / 100);

  const filteredLinks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return links.filter((link) => {
      if (selectedCategory === 'Favoritos' && !link.favorite) return false;
      if (
        selectedCategory !== 'Todas' &&
        selectedCategory !== 'Favoritos' &&
        link.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        link.title.toLowerCase().includes(q) ||
        link.url.toLowerCase().includes(q) ||
        link.category.toLowerCase().includes(q) ||
        (link.tag && link.tag.toLowerCase().includes(q))
      );
    });
  }, [links, query, selectedCategory]);

  const handleSaveLink = (data: Omit<WorkLink, 'id'>, existingId?: string) => {
    setBaseCategories((prev) =>
      prev.includes(data.category) ? prev : [...prev, data.category],
    );
    if (existingId) {
      setLinks((prev) =>
        prev.map((item) => (item.id === existingId ? { ...data, id: existingId } : item)),
      );
      notify(`"${data.title}" atualizado`);
    } else {
      const newLink: WorkLink = {
        ...data,
        id: `link_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      };
      setLinks((prev) => [...prev, newLink]);
      notify(`"${data.title}" adicionado`);
    }
  };

  const handleToggleFavorite = (id: string) => {
    setLinks((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, favorite: !item.favorite } : item,
      ),
    );
  };

  const handleDeleteLink = (link: WorkLink) => {
    setLinks((prev) => prev.filter((item) => item.id !== link.id));
    notify(`"${link.title}" removido`);
  };

  const handleCommitBrand = () => {
    const cleaned = brandDraft.trim();
    if (cleaned) {
      setBrandName(cleaned);
    } else {
      setBrandDraft(brandName);
    }
    setEditingBrand(false);
  };

  const handleClearAll = () => {
    setLinks([]);
    setBaseCategories([]);
    setSelectedCategory('Todas');
    setQuery('');
    setClearConfirmOpen(false);
    notify('Sites e categorias limpos');
  };

  const handleRestoreDefaults = () => {
    setBaseCategories(DEFAULT_CATEGORIES);
    setLinks(DEFAULT_LINKS);
    setSelectedCategory('Todas');
    setQuery('');
    notify('Links padrão restaurados');
  };

  const handleExport = () => {
    const payload: BackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      brandName,
      categories,
      links,
      notes,
      theme,
      alarms,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workhub-arosh-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Backup JSON exportado');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<BackupPayload>;
        if (!Array.isArray(parsed.links)) {
          throw new Error('Formato inválido');
        }
        setLinks(parsed.links);
        if (Array.isArray(parsed.categories)) {
          setBaseCategories(parsed.categories);
        } else {
          const derived = Array.from(new Set(parsed.links.map((l) => l.category)));
          setBaseCategories(derived);
        }
        if (typeof parsed.brandName === 'string' && parsed.brandName.trim()) {
          setBrandName(parsed.brandName.trim());
        }
        if (typeof parsed.notes === 'string') setNotes(parsed.notes);
        if (Array.isArray(parsed.alarms)) setAlarms(parsed.alarms);
        if (parsed.theme === 'light' || parsed.theme === 'dark') {
          setTheme(parsed.theme);
        }
        notify(`Importados ${parsed.links.length} links`);
      } catch {
        notify('Arquivo JSON inválido');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleAddAlarm = (time: string, label: string) => {
    const newAlarm: AlarmItem = {
      id: `alarm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      time,
      label,
      enabled: true,
    };
    setAlarms((prev) => [...prev, newAlarm]);
    notify(`Alarme ${time} ativado`);
  };

  const handleToggleAlarm = (id: string) => {
    setAlarms((prev) =>
      prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)),
    );
  };

  const handleDeleteAlarm = (id: string) => {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
    notify('Alarme removido');
  };

  const handleSnoozeAlarm = () => {
    if (!ringingAlarm) return;
    const target = new Date(Date.now() + 5 * 60 * 1000);
    const hh = String(target.getHours()).padStart(2, '0');
    const mm = String(target.getMinutes()).padStart(2, '0');
    const snoozeTime = `${hh}:${mm}`;
    setAlarms((prev) => [
      ...prev,
      {
        id: `alarm_snooze_${Date.now()}`,
        time: snoozeTime,
        label: `${ringingAlarm.label} (soneca)`,
        enabled: true,
      },
    ]);
    setRingingAlarm(null);
    notify(`Soneca definida para ${snoozeTime}`);
  };

  const nextAlarmLabel = useMemo(() => {
    const active = alarms.filter((a) => a.enabled).sort((a, b) => a.time.localeCompare(b.time));
    if (active.length === 0) return null;
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const cur = `${hh}:${mm}`;
    const upcoming = active.find((a) => a.time > cur) ?? active[0];
    return upcoming.time;
  }, [alarms, now]);

  const timeFormatted = now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateFormatted = now.toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
  const greeting = getGreeting(now.getHours());

  const alarmOverlays = (
    <>
      <AlarmModal
        isOpen={alarmModalOpen}
        alarms={alarms}
        onClose={() => setAlarmModalOpen(false)}
        onAdd={handleAddAlarm}
        onToggle={handleToggleAlarm}
        onDelete={handleDeleteAlarm}
        onTestSound={playAlarmChime}
      />

      {ringingAlarm && (
        <div className="modal-backdrop" role="alertdialog" aria-modal="true" aria-label="Alarme tocando">
          <div className="modal-card alarm-ring-card">
            <span className="metric-label">Despertador</span>
            <div className="alarm-ring-time">{ringingAlarm.time}</div>
            <div className="alarm-ring-label">{ringingAlarm.label}</div>
            <div className="alarm-ring-actions">
              <button type="button" className="btn-wire" onClick={handleSnoozeAlarm}>
                Soneca +5m
              </button>
              <button
                type="button"
                className="btn-wire solid"
                onClick={() => setRingingAlarm(null)}
              >
                Desligar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (viewMode === 'standby') {
    return (
      <>
        <StandbyScreen
          now={now}
          brandName={brandName}
          theme={theme}
          linksCount={links.length}
          favoriteCount={favoriteCount}
          nextAlarmLabel={nextAlarmLabel}
          onOpenAlarms={() => setAlarmModalOpen(true)}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          onExit={() => setViewMode('dashboard')}
        />
        {alarmOverlays}
        {toast && (
          <div className="toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="sheet">
      <header className="sheet-header">
        <div className="brand-wrap">
          {editingBrand ? (
            <input
              ref={brandInputRef}
              type="text"
              className="brand-title-input"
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
              className="brand-title brand-title-btn"
              title="Clique para editar o nome do painel"
              onClick={() => {
                setBrandDraft(brandName);
                setEditingBrand(true);
              }}
            >
              {brandName}
            </button>
          )}
          <span className="brand-sub">
            {greeting} · {dateFormatted}
          </span>
        </div>

        <nav className="header-controls" aria-label="Controles do painel">
          <button
            type="button"
            className={`hdr-btn ${nextAlarmLabel ? 'active' : ''}`}
            onClick={() => setAlarmModalOpen(true)}
          >
            <Bell size={12} />
            <span>{nextAlarmLabel ? `Alarme ${nextAlarmLabel}` : 'Alarme'}</span>
          </button>
          <button
            type="button"
            className="hdr-btn"
            onClick={() => setViewMode('standby')}
          >
            <Clock size={12} />
            <span>Descanso</span>
          </button>
          <button
            type="button"
            className={`hdr-btn ${showNotes ? 'active' : ''}`}
            onClick={() => setShowNotes((v) => !v)}
          >
            <StickyNote size={12} />
            <span>Notas</span>
          </button>
          <button type="button" className="hdr-btn" onClick={handleExport}>
            <Download size={12} />
            <span>Exportar</span>
          </button>
          <button
            type="button"
            className="hdr-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={12} />
            <span>Importar</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImport}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            className="menu-lines"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            title={theme === 'light' ? 'Mudar para tema escuro' : 'Mudar para tema claro'}
            aria-label="Alternar tema"
          >
            <span />
            <span />
            <span />
          </button>
        </nav>
      </header>

      <section className="capsule-bar" aria-label="Relógio e busca rápida">
        <div className="capsule-clock-group">
          <button
            type="button"
            className="circle-btn"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            title="Alternar tema claro/escuro"
            aria-label="Alternar tema"
          >
            <Minus size={14} />
          </button>
          <span className="capsule-clock">{timeFormatted}</span>
          <button
            type="button"
            className="circle-btn"
            onClick={() => {
              setEditingLink(null);
              setModalDefaultCategory(
                selectedCategory !== 'Todas' && selectedCategory !== 'Favoritos'
                  ? selectedCategory
                  : undefined,
              );
              setModalOpen(true);
            }}
            title="Adicionar novo link"
            aria-label="Adicionar novo link"
          >
            <Plus size={14} />
          </button>
        </div>

        <div className="capsule-search">
          <input
            ref={searchRef}
            type="text"
            className="capsule-search-input"
            placeholder="Buscar ferramenta ou tag..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filtrar ferramentas"
          />
          {query ? (
            <button
              type="button"
              className="row-text-btn"
              onClick={() => setQuery('')}
              aria-label="Limpar busca"
            >
              <X size={14} />
            </button>
          ) : (
            <span className="kbd-mono">/</span>
          )}
        </div>

        <div
          className="capsule-ring"
          title={`${favoriteCount} de ${links.length} links fixados como favoritos`}
        >
          <svg width="60" height="60" viewBox="0 0 60 60">
            <circle cx="30" cy="30" r={ringRadius} className="ring-track" />
            <circle
              cx="30"
              cy="30"
              r={ringRadius}
              className="ring-fill"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
            />
          </svg>
          <span className="ring-label">{favPct}%</span>
        </div>
      </section>

      <section className={`modules-grid ${showNotes ? '' : 'notes-hidden'}`}>
        <article className="wire-module">
          <div className="module-col-left">
            <div className="module-head">
              <div>
                <h2 className="module-title">Módulos</h2>
                <p className="module-status">Ativos ({categories.length})</p>
              </div>
              <button
                type="button"
                className="text-action"
                onClick={() => setSelectedCategory('Todas')}
              >
                Reset
              </button>
            </div>

            <div className="schematic-panels" role="group" aria-label="Mapa de categorias">
              {categories.slice(0, 6).map((cat) => {
                const count = categoryCounts.get(cat) ?? 0;
                const filledSlots = Math.round((count / maxCategoryCount) * 5);
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`schematic-col ${isActive ? 'active' : ''}`}
                    onClick={() =>
                      setSelectedCategory((prev) => (prev === cat ? 'Todas' : cat))
                    }
                    title={`${cat}: ${count} links`}
                  >
                    <span className="schematic-label">{getShortCode(cat)}</span>
                    <span className="schematic-stack">
                      {[0, 1, 2, 3, 4].map((slot) => (
                        <span
                          key={slot}
                          className={`schematic-cell ${slot < filledSlots ? 'filled' : ''}`}
                        />
                      ))}
                    </span>
                    <span className="schematic-count">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="module-metrics">
            <div className="metric-item">
              <span className="metric-label">Total de Links</span>
              <span className="metric-value">{links.length}</span>
            </div>
            <div className="metric-item">
              <span className="metric-label">Favoritos (ON)</span>
              <span className="metric-value">
                {favoriteCount}/{links.length}
              </span>
            </div>
            <div className="metric-item">
              <span className="metric-label">Tema</span>
              <div className="theme-switch-group">
                <span className="theme-switch-label" data-side="light">
                  Claro
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={theme === 'dark'}
                  aria-label="Alternar entre tema claro e escuro"
                  className="theme-toggle"
                  onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
                >
                  <span className="theme-toggle-knob" aria-hidden="true" />
                </button>
                <span className="theme-switch-label" data-side="dark">
                  Escuro
                </span>
              </div>
            </div>
          </div>
        </article>

        {showNotes && (
          <QuickNotes notes={notes} onChange={setNotes} onNotify={notify} />
        )}
      </section>

      <section aria-label="Lista de ferramentas">
        <div className="ledger-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="add-btn-mono"
              onClick={() => {
                setEditingLink(null);
                setModalDefaultCategory(
                  selectedCategory !== 'Todas' && selectedCategory !== 'Favoritos'
                    ? selectedCategory
                    : undefined,
                );
                setModalOpen(true);
              }}
            >
              +ADD
            </button>

            <div className="view-switch-group">
              <span className={`view-switch-label ${viewLayout === 'list' ? 'active' : ''}`}>
                Lista
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={viewLayout === 'grid'}
                aria-label="Alternar entre visualização em lista e grid"
                className={`view-toggle ${viewLayout === 'grid' ? 'is-grid' : ''}`}
                onClick={() => setViewLayout((v) => (v === 'list' ? 'grid' : 'list'))}
              >
                <span className="view-toggle-knob" aria-hidden="true" />
              </button>
              <span className={`view-switch-label ${viewLayout === 'grid' ? 'active' : ''}`}>
                Grid
              </span>
            </div>

            {(links.length > 0 || categories.length > 0) && (
              <button
                type="button"
                className="btn-discreet"
                onClick={() => setClearConfirmOpen(true)}
                title="Limpar todos os sites e categorias"
              >
                Limpar
              </button>
            )}
          </div>

          <div className="ledger-filters" role="tablist" aria-label="Filtrar categoria">
            <button
              type="button"
              className={`filter-tab ${selectedCategory === 'Todas' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('Todas')}
            >
              Todas ({links.length})
            </button>
            <button
              type="button"
              className={`filter-tab ${selectedCategory === 'Favoritos' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('Favoritos')}
            >
              Favoritos ({favoriteCount})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-tab ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredLinks.length === 0 ? (
          <div className="ledger">
            <div className="ledger-row is-empty">
              <span className="col-idx">--</span>
              <span>
                {links.length === 0 && categories.length === 0
                  ? 'Painel limpo. Adicione seus sites e categorias conforme a necessidade.'
                  : selectedCategory === 'Estudos' && !query.trim()
                    ? 'Nenhum link em Estudos ainda.'
                    : 'Nenhuma ferramenta encontrada para este filtro.'}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {links.length === 0 && categories.length === 0 && (
                  <button
                    type="button"
                    className="btn-discreet"
                    onClick={handleRestoreDefaults}
                  >
                    Restaurar padrão
                  </button>
                )}
                <button
                  type="button"
                  className="add-btn-mono"
                  onClick={() => {
                    if (links.length === 0 && categories.length === 0) {
                      setEditingLink(null);
                      setModalDefaultCategory(undefined);
                      setModalOpen(true);
                    } else if (selectedCategory === 'Estudos' && !query.trim()) {
                      setEditingLink(null);
                      setModalDefaultCategory('Estudos');
                      setModalOpen(true);
                    } else {
                      setQuery('');
                      setSelectedCategory('Todas');
                    }
                  }}
                >
                  {links.length === 0 && categories.length === 0
                    ? '+Adicionar'
                    : selectedCategory === 'Estudos' && !query.trim()
                      ? '+Adicionar'
                      : 'Limpar filtro'}
                </button>
              </div>
            </div>
          </div>
        ) : viewLayout === 'grid' ? (
          <div className="links-grid">
            {filteredLinks.map((link, idx) => (
              <article
                key={link.id}
                className={`grid-card ${link.favorite ? 'is-fav' : ''}`}
              >
                <div className="grid-card-top">
                  <span className="col-idx">{String(idx + 1).padStart(2, '0')}</span>
                  <span className="grid-card-cat">{link.category}</span>
                </div>

                <div className="grid-card-body">
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="grid-card-title"
                  >
                    {link.title}
                  </a>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="grid-card-domain"
                  >
                    {extractDomain(link.url)}
                  </a>
                </div>

                <div className="grid-card-footer">
                  <div className="grid-card-meta">
                    <span className="col-tag">{link.tag ? `[${link.tag}]` : '—'}</span>
                    <div className="grid-card-actions">
                      <button
                        type="button"
                        className="row-text-btn"
                        onClick={() => {
                          setEditingLink(link);
                          setModalDefaultCategory(undefined);
                          setModalOpen(true);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="row-text-btn"
                        onClick={() => handleDeleteLink(link)}
                      >
                        Del
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={`pill-toggle ${link.favorite ? 'is-on' : 'is-off'}`}
                    onClick={() => handleToggleFavorite(link.id)}
                    aria-pressed={link.favorite}
                    title={
                      link.favorite
                        ? 'Remover dos favoritos'
                        : 'Fixar nos favoritos'
                    }
                  >
                    <span className="knob" aria-hidden="true" />
                    <span className="toggle-text">{link.favorite ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="ledger">
            {filteredLinks.map((link, idx) => (
              <div
                key={link.id}
                className={`ledger-row ${link.favorite ? 'is-fav' : ''}`}
              >
                <span className="col-idx">{String(idx + 1).padStart(2, '0')}</span>

                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="col-name"
                >
                  {link.title}
                </a>

                <span className="col-cat">{link.category}</span>

                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="col-domain"
                >
                  {extractDomain(link.url)}
                </a>

                <span className="col-tag">{link.tag ? `[${link.tag}]` : '—'}</span>

                <div className="col-actions">
                  <button
                    type="button"
                    className="row-text-btn"
                    onClick={() => {
                      setEditingLink(link);
                      setModalDefaultCategory(undefined);
                      setModalOpen(true);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="row-text-btn"
                    onClick={() => handleDeleteLink(link)}
                  >
                    Del
                  </button>
                </div>

                <button
                  type="button"
                  className={`pill-toggle ${link.favorite ? 'is-on' : 'is-off'}`}
                  onClick={() => handleToggleFavorite(link.id)}
                  aria-pressed={link.favorite}
                  title={
                    link.favorite
                      ? 'Remover dos favoritos'
                      : 'Fixar nos favoritos'
                  }
                >
                  <span className="knob" aria-hidden="true" />
                  <span className="toggle-text">{link.favorite ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <LinkModal
        isOpen={modalOpen}
        editingLink={editingLink}
        defaultCategory={modalDefaultCategory}
        categories={categories}
        onClose={() => {
          setModalOpen(false);
          setModalDefaultCategory(undefined);
        }}
        onSave={handleSaveLink}
      />

      {alarmOverlays}

      {clearConfirmOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setClearConfirmOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar limpeza"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Limpar painel</h2>
              <button
                type="button"
                className="circle-btn"
                onClick={() => setClearConfirmOpen(false)}
                aria-label="Fechar"
                style={{ width: 24, height: 24 }}
              >
                <X size={13} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 12.5, lineHeight: 1.5, color: 'var(--ink)' }}>
                Isso removerá todos os <strong>{links.length} sites</strong> e{' '}
                <strong>{categories.length} categorias</strong> para você começar do
                zero e adicionar apenas o que precisar.
              </p>
              <p style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                Dica: suas notas, alarmes e o nome do painel serão mantidos. Você pode
                exportar um backup JSON antes, se quiser.
              </p>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn-wire"
                onClick={() => setClearConfirmOpen(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-wire solid"
                onClick={handleClearAll}
              >
                Limpar tudo
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
