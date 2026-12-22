import React, { useRef, useState } from 'react';
import type { ThemeCartridge } from '../types';
import {
  SYSTEM_FALLBACK_THEME,
  downloadThemeCartridge,
  parseThemeFile,
} from '../utils/themeEngine';

interface ThemesPageProps {
  brandName: string;
  themes: ThemeCartridge[];
  activeThemeId: string | null;
  onSelectTheme: (id: string) => void;
  onUpdateTheme: (updated: ThemeCartridge) => void;
  onLoadTheme: (cartridge: ThemeCartridge) => void;
  onEjectTheme: (id: string) => void;
  onRestoreDefaults: () => void;
  onExit: () => void;
  onNotify: (msg: string) => void;
  onTick: (kind?: 'tick' | 'page' | 'confirm') => void;
}

export const ThemesPage: React.FC<ThemesPageProps> = ({
  brandName,
  themes,
  activeThemeId,
  onSelectTheme,
  onUpdateTheme,
  onLoadTheme,
  onEjectTheme,
  onRestoreDefaults,
  onExit,
  onNotify,
  onTick,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [inspectId, setInspectId] = useState<string | null>(activeThemeId ?? themes[0]?.id ?? null);

  const selectedTheme =
    themes.find((t) => t.id === inspectId) ??
    themes.find((t) => t.id === activeThemeId) ??
    themes[0] ??
    SYSTEM_FALLBACK_THEME;

  const isFallback = selectedTheme.id === SYSTEM_FALLBACK_THEME.id;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseThemeFile(String(reader.result));
        onLoadTheme(parsed);
        setInspectId(parsed.id);
        onTick('confirm');
        onNotify(`Tema "${parsed.name}" carregado`);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Arquivo inválido';
        onNotify(`Erro: ${message}`);
      } finally {
        if (fileRef.current) fileRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const updateColor = (key: 'bg' | 'fg' | 'accent', value: string) => {
    if (isFallback) return;
    const nextColors = {
      ...selectedTheme.colors,
      [key]: value,
    };
    if (key === 'bg') delete nextColors.outerBg;
    if (key === 'bg' || key === 'fg') {
      delete nextColors.panelBg;
      delete nextColors.fgBright;
      delete nextColors.fgMuted;
      delete nextColors.fgDim;
    }
    if (key === 'accent') delete nextColors.invFg;

    onUpdateTheme({
      ...selectedTheme,
      colors: nextColors,
    });
  };

  const toggleEffect = (key: 'scanlines' | 'paperGrain' | 'glow' | 'lcdMatrix') => {
    if (isFallback) return;
    onTick('tick');
    onUpdateTheme({
      ...selectedTheme,
      effects: {
        ...selectedTheme.effects,
        [key]: !selectedTheme.effects[key],
      },
    });
  };

  return (
    <section className="grid-screen themes-screen" aria-label="Gerenciador e customizador de temas">
      <header className="top-bar">
        <div className="top-left">
          <span className="grid-date">TEMAS</span>
          <span className="top-sep">|</span>
          <span>{brandName.toUpperCase()}</span>
        </div>
        <div className="top-right">
          <button
            type="button"
            className="fkey-btn active"
            onClick={() => fileRef.current?.click()}
          >
            CARREGAR TEMA
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
          <button type="button" className="fkey-btn" onClick={onExit}>
            [ESC] VOLTAR
          </button>
        </div>
      </header>

      <div className="themes-layout">
        <aside className="themes-bay" aria-label="Cartuchos carregados">
          <div className="themes-section-head">
            <span>SLOTS ({themes.length})</span>
            <button
              type="button"
              className="inline-clear"
              onClick={() => {
                onRestoreDefaults();
                setInspectId('ambar');
                onTick('page');
              }}
              title="Restaurar os 5 cartuchos padrão (AMBAR, PAPEL, CRYO, OLIVA, SINAL)"
            >
              RESTAURAR
            </button>
          </div>

          <div className="cartridge-list">
            {themes.length === 0 ? (
              <div className="cartridge-empty">
                <p>NENHUM TEMA NOS SLOTS</p>
                <p style={{ fontSize: 11, color: 'var(--fg-dim)' }}>
                  Sistema rodando no modo BASE neutro.
                </p>
                <button
                  type="button"
                  className="cmd-btn primary"
                  onClick={() => fileRef.current?.click()}
                >
                  CARREGAR TEMA (.JSON)
                </button>
              </div>
            ) : (
              themes.map((theme) => {
                const isActive = theme.id === activeThemeId;
                const isInspected = theme.id === selectedTheme.id;
                return (
                  <div
                    key={theme.id}
                    className={`cartridge-item ${isInspected ? 'inspected' : ''}`}
                    onClick={() => {
                      if (inspectId !== theme.id) onTick('tick');
                      setInspectId(theme.id);
                    }}
                  >
                    <div className="cartridge-top">
                      <div className="swatch-row" aria-hidden="true">
                        <span style={{ background: theme.colors.bg }} />
                        <span style={{ background: theme.colors.fg }} />
                        <span style={{ background: theme.colors.accent }} />
                      </div>
                      <span className="cartridge-name">{theme.name}</span>
                      {isActive && <span className="cartridge-active-tag">ATIVO</span>}
                    </div>

                    <div className="cartridge-meta">
                      <span>{theme.id}.theme.json</span>
                    </div>

                    <div className="cartridge-actions">
                      <button
                        type="button"
                        className={`cmd-btn ${isActive ? '' : 'primary'}`}
                        disabled={isActive}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTheme(theme.id);
                          setInspectId(theme.id);
                          onTick('confirm');
                          onNotify(`Tema "${theme.name}" ativado`);
                        }}
                      >
                        {isActive ? 'EM USO' : 'ATIVAR'}
                      </button>
                      <button
                        type="button"
                        className="cmd-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEjectTheme(theme.id);
                          onTick('page');
                        }}
                      >
                        EJETAR TEMA
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        <section className="themes-editor" aria-label="Customização do tema selecionado">
          <div className="themes-section-head">
            <span>EDITOR: {selectedTheme.name}</span>
            <span style={{ color: 'var(--fg-dim)', fontSize: 11 }}>
              {isFallback ? 'MODO BASE (SOMENTE LEITURA)' : 'EDIÇÃO AO VIVO'}
            </span>
          </div>

          <div className="editor-body">
            <div className="field-row">
              <label htmlFor="theme-name-input">Nome</label>
              <input
                id="theme-name-input"
                type="text"
                className="field-input"
                value={selectedTheme.name}
                disabled={isFallback}
                maxLength={24}
                onChange={(e) =>
                  onUpdateTheme({
                    ...selectedTheme,
                    name: e.target.value.toUpperCase(),
                  })
                }
              />
            </div>

            <div className="color-pickers-grid">
              <div className="color-picker-card">
                <label htmlFor="color-bg">01 · FUNDO (BG)</label>
                <div className="color-input-row">
                  <input
                    id="color-bg"
                    type="color"
                    className="color-swatch-input"
                    value={selectedTheme.colors.bg}
                    disabled={isFallback}
                    onChange={(e) => updateColor('bg', e.target.value)}
                  />
                  <input
                    type="text"
                    className="field-input"
                    value={selectedTheme.colors.bg}
                    disabled={isFallback}
                    maxLength={7}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (/^#[0-9a-fA-F]{6}$/.test(val)) updateColor('bg', val);
                    }}
                  />
                </div>
              </div>

              <div className="color-picker-card">
                <label htmlFor="color-fg">02 · TEXTO / LINHA (FG)</label>
                <div className="color-input-row">
                  <input
                    id="color-fg"
                    type="color"
                    className="color-swatch-input"
                    value={selectedTheme.colors.fg}
                    disabled={isFallback}
                    onChange={(e) => updateColor('fg', e.target.value)}
                  />
                  <input
                    type="text"
                    className="field-input"
                    value={selectedTheme.colors.fg}
                    disabled={isFallback}
                    maxLength={7}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (/^#[0-9a-fA-F]{6}$/.test(val)) updateColor('fg', val);
                    }}
                  />
                </div>
              </div>

              <div className="color-picker-card">
                <label htmlFor="color-accent">03 · DESTAQUE (ACCENT)</label>
                <div className="color-input-row">
                  <input
                    id="color-accent"
                    type="color"
                    className="color-swatch-input"
                    value={selectedTheme.colors.accent}
                    disabled={isFallback}
                    onChange={(e) => updateColor('accent', e.target.value)}
                  />
                  <input
                    type="text"
                    className="field-input"
                    value={selectedTheme.colors.accent}
                    disabled={isFallback}
                    maxLength={7}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (/^#[0-9a-fA-F]{6}$/.test(val)) updateColor('accent', val);
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="effects-row">
              <button
                type="button"
                className={`grid-toggle ${selectedTheme.effects.scanlines ? 'on' : ''}`}
                disabled={isFallback}
                onClick={() => toggleEffect('scanlines')}
              >
                SCANLINES {selectedTheme.effects.scanlines ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                className={`grid-toggle ${selectedTheme.effects.paperGrain ? 'on' : ''}`}
                disabled={isFallback}
                onClick={() => toggleEffect('paperGrain')}
              >
                PAPEL {selectedTheme.effects.paperGrain ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                className={`grid-toggle ${selectedTheme.effects.glow ? 'on' : ''}`}
                disabled={isFallback}
                onClick={() => toggleEffect('glow')}
              >
                GLOW {selectedTheme.effects.glow ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                className={`grid-toggle ${selectedTheme.effects.lcdMatrix ? 'on' : ''}`}
                disabled={isFallback}
                onClick={() => toggleEffect('lcdMatrix')}
              >
                LCD {selectedTheme.effects.lcdMatrix ? 'ON' : 'OFF'}
              </button>
            </div>

            <div
              className="theme-preview"
              style={{
                background: selectedTheme.colors.bg,
                borderColor: selectedTheme.colors.fg,
                color: selectedTheme.colors.fg,
              }}
            >
              <div className="preview-top" style={{ borderBottomColor: selectedTheme.colors.fg }}>
                <span>22-Dec-26 | {selectedTheme.name}</span>
                <span>10:42 am</span>
              </div>
              <div className="preview-row">01 · ServiceNow — Suporte</div>
              <div
                className="preview-row active"
                style={{
                  background: selectedTheme.colors.accent,
                  color: selectedTheme.colors.bg,
                }}
              >
                02 ★ Antigravity — IA
              </div>
              <div className="preview-row">03 · GitHub — Projetos</div>
              <div
                className="preview-foot"
                style={{
                  background: selectedTheme.colors.accent,
                  color: selectedTheme.colors.bg,
                }}
              >
                Preview do cartucho externo · {selectedTheme.id}.theme.json
              </div>
            </div>

            <div className="editor-actions">
              <button
                type="button"
                className="cmd-btn primary"
                disabled={isFallback}
                onClick={() => {
                  downloadThemeCartridge(selectedTheme);
                  onTick('confirm');
                  onNotify(`Cartucho "${selectedTheme.id}.theme.json" exportado`);
                }}
              >
                EXPORTAR .THEME.JSON
              </button>
              <button
                type="button"
                className="cmd-btn"
                disabled={isFallback}
                onClick={() => {
                  onEjectTheme(selectedTheme.id);
                  onTick('page');
                }}
              >
                EJETAR TEMA
              </button>
            </div>
          </div>
        </section>
      </div>

      <footer className="status-footer">
        <div>
          Gerenciador de cartuchos externos · Tema ativo:{' '}
          {themes.find((t) => t.id === activeThemeId)?.name ?? SYSTEM_FALLBACK_THEME.name}
        </div>
        <div className="status-line-sub">
          Carregue arquivos .theme.json externos ou ejete os cartuchos atuais · ESC para voltar
        </div>
      </footer>
    </section>
  );
};
