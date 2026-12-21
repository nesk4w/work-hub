import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_LINKS,
  DEFAULT_NOTES,
} from './data/defaultLinks';
import { LinkModal } from './components/LinkModal';
import { QuickNotes } from './components/QuickNotes';
import { StandbyScreen } from './components/StandbyScreen';
import type { BackupPayload, WorkLink } from './types';

const STORAGE_KEYS = {
  links: 'workhub_links_v2',
  notes: 'workhub_notes_v2',
  theme: 'workhub_theme_v1',
  showNotes: 'workhub_show_notes_v1',
};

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
    if (!raw) return DEFAULT_LINKS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_LINKS;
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
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<WorkLink | null>(null);
  const [modalDefaultCategory, setModalDefaultCategory] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  const searchRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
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
    const set = new Set<string>(DEFAULT_CATEGORIES);
    links.forEach((l) => set.add(l.category));
    return Array.from(set);
  }, [links]);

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

  const handleExport = () => {
    const payload: BackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      links,
      notes,
      theme,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workhub-backup-${new Date().toISOString().slice(0, 10)}.json`;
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
        if (typeof parsed.notes === 'string') setNotes(parsed.notes);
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

  if (viewMode === 'standby') {
    return (
      <StandbyScreen
        now={now}
        theme={theme}
        linksCount={links.length}
        favoriteCount={favoriteCount}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        onExit={() => setViewMode('dashboard')}
      />
    );
  }

  return (
    <div className="sheet">
      <header className="sheet-header">
        <div className="brand-wrap">
          <h1 className="brand-title">WorkHub</h1>
          <span className="brand-sub">
            {greeting} · {dateFormatted}
          </span>
        </div>

        <nav className="header-controls" aria-label="Controles do painel">
          <button
            type="button"
            className="text-action"
            onClick={() => setViewMode('standby')}
          >
            Descanso
          </button>
          <button
            type="button"
            className={`text-action ${showNotes ? 'active' : ''}`}
            onClick={() => setShowNotes((v) => !v)}
          >
            Notas
          </button>
          <button type="button" className="text-action" onClick={handleExport}>
            Exportar
          </button>
          <button
            type="button"
            className="text-action"
            onClick={() => fileInputRef.current?.click()}
          >
            Importar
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
            placeholder="Filtrar ferramentas, domínios ou tags..."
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

        <div className="ledger">
          {filteredLinks.length === 0 ? (
            <div className="ledger-row is-empty">
              <span className="col-idx">--</span>
              <span>
                {selectedCategory === 'Estudos' && !query.trim()
                  ? 'Nenhum link em Estudos ainda.'
                  : 'Nenhuma ferramenta encontrada para este filtro.'}
              </span>
              <button
                type="button"
                className="add-btn-mono"
                onClick={() => {
                  if (selectedCategory === 'Estudos' && !query.trim()) {
                    setEditingLink(null);
                    setModalDefaultCategory('Estudos');
                    setModalOpen(true);
                  } else {
                    setQuery('');
                    setSelectedCategory('Todas');
                  }
                }}
              >
                {selectedCategory === 'Estudos' && !query.trim()
                  ? '+Adicionar'
                  : 'Limpar filtro'}
              </button>
            </div>
          ) : (
            filteredLinks.map((link, idx) => (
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
            ))
          )}
        </div>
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

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
