import React, { useEffect, useRef, useState } from 'react';
import { ambientSynth } from '../utils/soundtrackEngine';

export type VisualizerMode = 'wave' | 'bars' | 'ascii' | 'radar';

const VIZ_MODES: VisualizerMode[] = ['wave', 'bars', 'ascii', 'radar'];
const VIZ_LABELS: Record<VisualizerMode, string> = {
  wave: 'WAVE',
  bars: 'BARS',
  ascii: 'ASCII',
  radar: 'RADAR',
};
const ASCII_BLOCKS = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];

interface StandbyScreenProps {
  now: Date;
  brandName: string;
  activeThemeName: string;
  linksCount: number;
  favoriteCount: number;
  isAudioPlaying: boolean;
  onOpenAlarms: () => void;
  onOpenThemes: () => void;
  onOpenAudio: () => void;
  onExit: () => void;
}

interface WeatherData {
  temperature: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  city: string;
}

const DEFAULT_COORDS = {
  city: 'Fortaleza, CE',
  lat: -3.7319,
  lon: -38.5267,
};

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function describeWeather(code: number): string {
  if (code === 0) return 'Céu limpo';
  if (code === 1) return 'Poucas nuvens';
  if (code === 2) return 'Parcialmente nublado';
  if (code === 3) return 'Nublado';
  if (code >= 45 && code <= 48) return 'Neblina';
  if (code >= 51 && code <= 57) return 'Garoa';
  if (code >= 61 && code <= 67) return 'Chuva';
  if (code >= 80 && code <= 82) return 'Pancadas de chuva';
  if (code >= 95) return 'Tempestade';
  return 'Tempo estável';
}

function getGreeting(hour: number): string {
  if (hour < 12) return 'BOM DIA';
  if (hour < 18) return 'BOA TARDE';
  return 'BOA NOITE';
}

const FALLBACK_WEATHER: WeatherData = {
  temperature: 29,
  humidity: 71,
  windSpeed: 18,
  weatherCode: 2,
  city: DEFAULT_COORDS.city,
};

function getInitialVizMode(): VisualizerMode {
  try {
    const saved = localStorage.getItem('amberdeck_viz_mode_v1');
    if (saved === 'wave' || saved === 'bars' || saved === 'ascii' || saved === 'radar') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'wave';
}

export const StandbyScreen: React.FC<StandbyScreenProps> = ({
  now,
  brandName,
  activeThemeName,
  linksCount,
  favoriteCount,
  isAudioPlaying,
  onOpenAlarms,
  onOpenThemes,
  onOpenAudio,
  onExit,
}) => {
  const [weather, setWeather] = useState<WeatherData>(FALLBACK_WEATHER);
  const [vizMode, setVizMode] = useState<VisualizerMode>(getInitialVizMode);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const asciiRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem('amberdeck_viz_mode_v1', vizMode);
    } catch {
      // ignore
    }
  }, [vizMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'v' || e.key === 'V') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        setVizMode((cur) => VIZ_MODES[(VIZ_MODES.indexOf(cur) + 1) % VIZ_MODES.length]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function fetchWeather() {
      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${DEFAULT_COORDS.lat}` +
          `&longitude=${DEFAULT_COORDS.lon}` +
          `&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m` +
          `&timezone=America%2FFortaleza`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) return;
        const json = await res.json();
        const cur = json?.current;
        if (!cur || !active) return;

        setWeather({
          temperature: Math.round(cur.temperature_2m),
          humidity: Math.round(cur.relative_humidity_2m),
          windSpeed: Math.round(cur.wind_speed_10m),
          weatherCode: Number(cur.weather_code ?? 0),
          city: DEFAULT_COORDS.city,
        });
      } catch {
        // keep offline fallback
      }
    }

    fetchWeather();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    const startTs = performance.now();
    const freqData = new Uint8Array(64);
    const timeData = new Uint8Array(64);

    const draw = (ts: number) => {
      const t = (ts - startTs) / 1000;
      const styles = getComputedStyle(document.documentElement);
      const fg = styles.getPropertyValue('--fg').trim() || '#f6b93b';
      const fgBright = styles.getPropertyValue('--fg-bright').trim() || fg;
      const fgDim = styles.getPropertyValue('--fg-dim').trim() || 'rgba(246,185,59,0.28)';

      const analyser = ambientSynth.getAnalyser();
      const hasLive = Boolean(analyser && ambientSynth.isPlaying());
      if (hasLive && analyser) {
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);
      } else {
        const amp = isAudioPlaying ? 0.85 : 0.24;
        for (let i = 0; i < 64; i += 1) {
          const wave = Math.sin(t * 2.1 + i * 0.26) * 0.5 + Math.cos(t * 1.15 - i * 0.14) * 0.5;
          timeData[i] = Math.round(128 + wave * 64 * amp);
          const bar = Math.abs(Math.sin(t * 1.9 + i * 0.34)) * 0.65 + Math.abs(Math.cos(t * 0.9 + i * 0.12)) * 0.35;
          freqData[i] = Math.round(bar * 220 * amp + 14);
        }
      }

      const getBand = (idx: number, count: number): number => {
        if (!hasLive) return freqData[idx % freqData.length] / 255;
        const center = (count - 1) / 2;
        const dist = Math.abs(idx - center) / Math.max(1, center);
        const bin = Math.min(13, Math.floor(dist * 11));
        const raw = freqData[bin] / 255;
        const ripple = Math.sin(t * 2.6 + idx * 0.55) * 0.06;
        return Math.max(0.06, Math.min(1, raw * 1.15 + ripple));
      };

      if (vizMode === 'ascii') {
        if (asciiRef.current) {
          const cols = 22;
          let line = '';
          for (let i = 0; i < cols; i += 1) {
            const v = getBand(i, cols);
            const idx = Math.min(ASCII_BLOCKS.length - 1, Math.floor(v * ASCII_BLOCKS.length));
            line += ASCII_BLOCKS[idx];
          }
          asciiRef.current.textContent = line;
        }
      } else if (canvasRef.current) {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          if (vizMode === 'wave') {
            ctx.strokeStyle = fgDim;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, h / 2);
            ctx.lineTo(w, h / 2);
            ctx.stroke();

            ctx.strokeStyle = fgBright;
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < timeData.length; i += 1) {
              const x = (i / (timeData.length - 1)) * w;
              const v = (timeData[i] - 128) / 128;
              const y = h / 2 + v * (h * 0.42);
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          } else if (vizMode === 'bars') {
            const bars = 28;
            const gap = 4;
            const barW = (w - gap * (bars - 1)) / bars;
            for (let i = 0; i < bars; i += 1) {
              const v = Math.max(0.06, getBand(i, bars));
              const totalH = v * (h - 6);
              const segH = 4;
              const segGap = 2;
              const segCount = Math.max(1, Math.floor(totalH / (segH + segGap)));
              const x = i * (barW + gap);
              ctx.fillStyle = v > 0.65 ? fgBright : fg;
              for (let s = 0; s < segCount; s += 1) {
                const y = h - (s + 1) * (segH + segGap);
                ctx.fillRect(x, y, barW, segH);
              }
            }
          } else if (vizMode === 'radar') {
            const cx = w / 2;
            const cy = h / 2;
            const baseR = Math.min(w, h) * 0.24;
            ctx.strokeStyle = fgDim;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx, cy, baseR * 1.48, 0, Math.PI * 2);
            ctx.stroke();

            const pts = 40;
            ctx.strokeStyle = fgBright;
            ctx.lineWidth = 1.75;
            ctx.beginPath();
            for (let i = 0; i <= pts; i += 1) {
              const angle = (i / pts) * Math.PI * 2 - Math.PI / 2;
              const v = getBand(i % pts, pts);
              const r = baseR + v * (baseR * 0.72);
              const x = cx + Math.cos(angle) * r;
              const y = cy + Math.sin(angle) * r;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();
          }
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [vizMode, isAudioPlaying, activeThemeName]);

  const cycleViz = () => {
    setVizMode((cur) => VIZ_MODES[(VIZ_MODES.indexOf(cur) + 1) % VIZ_MODES.length]);
  };

  const gridDate = `${now.getDate()}-${MONTHS_EN[now.getMonth()]}-${String(now.getFullYear()).slice(-2)}`;
  const clockText = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const fullDate = now.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const favPct = linksCount > 0 ? Math.round((favoriteCount / linksCount) * 100) : 0;

  return (
    <section className="standby-screen" aria-label="Tela de descanso">
      <header className="top-bar">
        <div className="top-left">
          <span className="grid-date">{gridDate}</span>
          <span className="top-sep">|</span>
          <span>{brandName.toUpperCase()}</span>
        </div>
        <div className="top-right">
          <button type="button" className="fkey-btn" onClick={cycleViz} title="Trocar visualização da trilha [V]">
            [V] {VIZ_LABELS[vizMode]}
          </button>
          <button
            type="button"
            className={`fkey-btn ${isAudioPlaying ? 'active' : ''}`}
            onClick={onOpenAudio}
          >
            {isAudioPlaying ? '[F8] TRILHA ON' : '[F8] TRILHA'}
          </button>
          <button type="button" className="fkey-btn" onClick={onOpenAlarms}>
            [F3] ALARME
          </button>
          <button type="button" className="fkey-btn" onClick={onOpenThemes}>
            [F6] {activeThemeName}
          </button>
          <button type="button" className="fkey-btn" onClick={onExit}>
            [ESC] VOLTAR
          </button>
        </div>
      </header>

      <div className="standby-center">
        <div className="standby-greeting">{getGreeting(now.getHours())}</div>
        <div className="standby-clock">{clockText}</div>
        <div className="standby-date">{fullDate}</div>

        <div className="standby-viz" onClick={cycleViz} title="Clique para alternar: WAVE / BARS / ASCII / RADAR">
          {vizMode === 'ascii' ? (
            <div className="standby-viz-ascii" ref={asciiRef}>
              ▂▃▄▅▆▅▄▃▂▃▄▅▆▅▄▃▂▃▄▅▆▅▄▃▂▃▄▅▆▅▄▃
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              width={460}
              height={vizMode === 'radar' ? 120 : 84}
              className="standby-viz-canvas"
            />
          )}
          <div className="standby-viz-label">
            VIS: {VIZ_LABELS[vizMode]} · {isAudioPlaying ? 'AUDIO ATIVO' : 'MODO IDLE'}
          </div>
        </div>

        <div className="standby-weather">
          <span className="standby-temp">{weather.temperature}°C</span>
          <div style={{ textAlign: 'left' }}>
            <div>
              {describeWeather(weather.weatherCode)} · {weather.city}
            </div>
            <div style={{ color: 'var(--fg-muted)', fontSize: 11 }}>
              UMID {weather.humidity}% · VENTO {weather.windSpeed} km/h
            </div>
          </div>
        </div>
      </div>

      <footer className="status-footer">
        <div>
          {linksCount} REGISTROS · {favoriteCount} FAVORITOS ({favPct}%)
        </div>
        <div className="status-line-sub">
          [V] Trocar visualizador ({VIZ_MODES.map((m) => VIZ_LABELS[m]).join(' / ')}) · [ESC] Voltar
        </div>
      </footer>
    </section>
  );
};
