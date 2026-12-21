import React, { useEffect, useState } from 'react';
import {
  Bell,
  Cloud,
  CloudDrizzle,
  CloudLightning,
  CloudRain,
  CloudSun,
  Sun,
} from 'lucide-react';

interface StandbyScreenProps {
  now: Date;
  brandName: string;
  theme: 'light' | 'dark';
  linksCount: number;
  favoriteCount: number;
  nextAlarmLabel: string | null;
  onOpenAlarms: () => void;
  onToggleTheme: () => void;
  onExit: () => void;
}

interface WeatherData {
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  city: string;
  updatedAt: string;
  isLive: boolean;
}

const DEFAULT_COORDS = {
  city: 'Fortaleza, CE',
  lat: -3.7319,
  lon: -38.5267,
};

function describeWeather(code: number): string {
  if (code === 0) return 'Céu limpo';
  if (code === 1) return 'Poucas nuvens';
  if (code === 2) return 'Parcialmente nublado';
  if (code === 3) return 'Nublado';
  if (code >= 45 && code <= 48) return 'Neblina';
  if (code >= 51 && code <= 57) return 'Garoa';
  if (code >= 61 && code <= 67) return 'Chuva';
  if (code >= 71 && code <= 77) return 'Neve';
  if (code >= 80 && code <= 82) return 'Pancadas de chuva';
  if (code >= 95) return 'Tempestade';
  return 'Tempo estável';
}

function renderWeatherIcon(code: number) {
  if (code === 0 || code === 1) return <Sun size={42} strokeWidth={1.25} />;
  if (code === 2) return <CloudSun size={42} strokeWidth={1.25} />;
  if (code >= 51 && code <= 57) return <CloudDrizzle size={42} strokeWidth={1.25} />;
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return <CloudRain size={42} strokeWidth={1.25} />;
  }
  if (code >= 95) return <CloudLightning size={42} strokeWidth={1.25} />;
  return <Cloud size={42} strokeWidth={1.25} />;
}

function getGreeting(hour: number): string {
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

const FALLBACK_WEATHER: WeatherData = {
  temperature: 29,
  apparentTemperature: 32,
  humidity: 71,
  windSpeed: 18,
  weatherCode: 2,
  city: DEFAULT_COORDS.city,
  updatedAt: '--:--',
  isLive: false,
};

export const StandbyScreen: React.FC<StandbyScreenProps> = ({
  now,
  brandName,
  theme,
  linksCount,
  favoriteCount,
  nextAlarmLabel,
  onOpenAlarms,
  onToggleTheme,
  onExit,
}) => {
  const [weather, setWeather] = useState<WeatherData>(FALLBACK_WEATHER);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function fetchWeather() {
      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${DEFAULT_COORDS.lat}` +
          `&longitude=${DEFAULT_COORDS.lon}` +
          `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
          `&timezone=America%2FFortaleza`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error('HTTP error');
        const json = await res.json();
        const cur = json?.current;
        if (!cur || !active) return;

        setWeather({
          temperature: Math.round(cur.temperature_2m),
          apparentTemperature: Math.round(cur.apparent_temperature),
          humidity: Math.round(cur.relative_humidity_2m),
          windSpeed: Math.round(cur.wind_speed_10m),
          weatherCode: Number(cur.weather_code ?? 0),
          city: DEFAULT_COORDS.city,
          updatedAt: new Date().toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          isLive: true,
        });
      } catch {
        // Keeps clean fallback state when offline
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchWeather();
    const timer = window.setInterval(fetchWeather, 10 * 60 * 1000);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
    };
  }, []);

  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const dateLong = now.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const dayProgress = Math.round(
    ((now.getHours() * 60 + now.getMinutes()) / 1440) * 100,
  );
  const ringRadius = 34;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - dayProgress / 100);

  return (
    <div className="standby-shell" aria-label="Tela de descanso e apresentação">
      <header className="sheet-header">
        <div className="brand-wrap">
          <h1 className="brand-title">{brandName}</h1>
          <span className="brand-sub">
            Modo apresentação · {getGreeting(now.getHours())}
          </span>
        </div>

        <div className="header-controls">
          <button
            type="button"
            className={`hdr-btn ${nextAlarmLabel ? 'active' : ''}`}
            onClick={onOpenAlarms}
          >
            <Bell size={12} />
            <span>{nextAlarmLabel ? `Alarme ${nextAlarmLabel}` : 'Alarme'}</span>
          </button>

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
              onClick={onToggleTheme}
            >
              <span className="theme-toggle-knob" aria-hidden="true" />
            </button>
            <span className="theme-switch-label" data-side="dark">
              Escuro
            </span>
          </div>

          <button type="button" className="btn-wire" onClick={onExit}>
            Voltar ao painel
          </button>
        </div>
      </header>

      <main className="standby-main">
        <section className="standby-clock-module" aria-label="Relógio digital">
          <div className="standby-clock-top">
            <span className="metric-label">Horário local · America/Fortaleza</span>
            <span className="metric-label">ESC para sair</span>
          </div>

          <div className="standby-clock-display">
            <span className="standby-digits">{hours}</span>
            <span className="standby-colon">:</span>
            <span className="standby-digits">{minutes}</span>
            <span className="standby-seconds">{seconds}</span>
          </div>

          <div className="standby-clock-bottom">
            <span className="standby-date">{dateLong}</span>

            <div className="standby-progress-wrap">
              <div className="standby-progress-meta">
                <span className="metric-label">Ciclo do dia</span>
                <span className="standby-progress-pct">{dayProgress}%</span>
              </div>
              <div className="standby-ring">
                <svg width="80" height="80" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r={ringRadius} className="ring-track" />
                  <circle
                    cx="40"
                    cy="40"
                    r={ringRadius}
                    className="ring-fill"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <span className="ring-label">{dayProgress}%</span>
              </div>
            </div>
          </div>
        </section>

        <section className="standby-bottom-grid">
          <article className="wire-module standby-weather-module" aria-label="Previsão do tempo">
            <div className="standby-weather-left">
              <div className="module-head">
                <div>
                  <h2 className="module-title">Tempo</h2>
                  <p className="module-status">{weather.city}</p>
                </div>
                <span className="metric-label">
                  {loading ? 'Atualizando...' : weather.isLive ? `Ao vivo · ${weather.updatedAt}` : 'Referência'}
                </span>
              </div>

              <div className="standby-temp-row">
                <span className="standby-weather-icon">
                  {renderWeatherIcon(weather.weatherCode)}
                </span>
                <div>
                  <div className="standby-temp-value">{weather.temperature}°C</div>
                  <div className="standby-weather-desc">
                    {describeWeather(weather.weatherCode)}
                  </div>
                </div>
              </div>
            </div>

            <div className="module-metrics">
              <div className="metric-item">
                <span className="metric-label">Sensação</span>
                <span className="metric-value">{weather.apparentTemperature}°C</span>
              </div>
              <div className="metric-item">
                <span className="metric-label">Umidade</span>
                <span className="metric-value">{weather.humidity}%</span>
              </div>
              <div className="metric-item">
                <span className="metric-label">Vento</span>
                <span className="metric-value">{weather.windSpeed} km/h</span>
              </div>
            </div>
          </article>

          <article className="wire-module standby-status-module" aria-label="Resumo do painel">
            <div className="module-col-left">
              <div className="module-head">
                <div>
                  <h2 className="module-title">Painel</h2>
                  <p className="module-status">Pronto para uso</p>
                </div>
              </div>

              <div className="standby-wave" aria-hidden="true">
                <svg viewBox="0 0 220 68" width="100%" height="68" fill="none">
                  <path
                    d="M4 58 L4 18 Q4 6 12 6 Q20 6 20 18 L20 50 Q20 62 28 62 Q36 62 36 50 L36 18 Q36 6 44 6 Q52 6 52 18 L52 50 Q52 62 60 62 Q68 62 68 50 L68 18 Q68 6 76 6 Q84 6 84 18 L84 50 Q84 62 92 62 Q100 62 100 50 L100 18 Q100 6 108 6 Q116 6 116 18 L116 50 Q116 62 124 62 Q132 62 132 50 L132 18 Q132 6 140 6 Q148 6 148 18 L148 50 Q148 62 156 62 Q164 62 164 50 L164 18 Q164 6 172 6 Q180 6 180 18 L180 50 Q180 62 188 62 Q196 62 196 50 L196 18 Q196 6 204 6 Q212 6 212 18 L212 58"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>

            <div className="module-metrics">
              <div className="metric-item">
                <span className="metric-label">Ferramentas</span>
                <span className="metric-value">{linksCount}</span>
              </div>
              <div className="metric-item">
                <span className="metric-label">Favoritos</span>
                <span className="metric-value">
                  {favoriteCount}/{linksCount}
                </span>
              </div>
              <div className="metric-item">
                <span className="metric-label">Despertador</span>
                <span className="metric-value">
                  {nextAlarmLabel ?? 'OFF'}
                </span>
              </div>
            </div>
          </article>
        </section>
      </main>
    </div>
  );
};
