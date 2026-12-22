import React, { useRef, useState } from 'react';
import { getAmbientProfile } from '../utils/soundtrackEngine';

export type AudioSourceTab = 'ambient' | 'file' | 'radio';
export type RadioStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export interface RadioStation {
  name: string;
  url: string;
}

export function parseM3uPlaylist(content: string): RadioStation[] {
  const lines = content.split(/\r?\n/);
  const stations: RadioStation[] = [];
  let pendingName = '';

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF')) {
      const commaIdx = line.indexOf(',');
      pendingName = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : '';
      continue;
    }
    if (line.startsWith('#')) continue;
    if (/^https?:\/\//i.test(line)) {
      let fallbackName = `Estação ${stations.length + 1}`;
      try {
        fallbackName = new URL(line).hostname.replace(/^www\./, '');
      } catch {
        // keep numbered fallback
      }
      stations.push({
        name: pendingName || fallbackName,
        url: line,
      });
      pendingName = '';
    }
  }

  return stations;
}

interface AudioModalProps {
  isOpen: boolean;
  activeThemeId: string | null;
  sourceTab: AudioSourceTab;
  isAmbientPlaying: boolean;
  isFilePlaying: boolean;
  fileName: string | null;
  fileLoop: boolean;
  radioUrl: string;
  radioStatus: RadioStatus;
  radioStations: RadioStation[];
  volume: number;
  onChangeTab: (tab: AudioSourceTab) => void;
  onToggleAmbient: () => void;
  onSelectFile: (file: File) => void;
  onToggleFilePlay: () => void;
  onToggleFileLoop: () => void;
  onEjectFile: () => void;
  onConnectRadio: (url: string) => void;
  onLoadM3uStations: (stations: RadioStation[], fileName: string) => void;
  onClearM3uStations: () => void;
  onToggleRadioPlay: () => void;
  onClearRadio: () => void;
  onChangeVolume: (vol: number) => void;
  onClose: () => void;
  onTick: (kind?: 'tick' | 'page' | 'confirm') => void;
  onNotify: (msg: string) => void;
}

const RADIO_STATUS_LABELS: Record<RadioStatus, string> = {
  idle: 'DESCONECTADO',
  loading: 'CONECTANDO...',
  playing: 'AO VIVO',
  paused: 'PAUSADO',
  error: 'ERRO AO CONECTAR',
};

export const AudioModal: React.FC<AudioModalProps> = ({
  isOpen,
  activeThemeId,
  sourceTab,
  isAmbientPlaying,
  isFilePlaying,
  fileName,
  fileLoop,
  radioUrl,
  radioStatus,
  radioStations,
  volume,
  onChangeTab,
  onToggleAmbient,
  onSelectFile,
  onToggleFilePlay,
  onToggleFileLoop,
  onEjectFile,
  onConnectRadio,
  onLoadM3uStations,
  onClearM3uStations,
  onToggleRadioPlay,
  onClearRadio,
  onChangeVolume,
  onClose,
  onTick,
  onNotify,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const m3uRef = useRef<HTMLInputElement>(null);
  const [radioDraft, setRadioDraft] = useState(radioUrl);

  if (!isOpen) return null;

  const profile = getAmbientProfile(activeThemeId);
  const volPct = Math.round(volume * 100);
  const barFilled = Math.round(volume * 12);
  const volBar = `[${'█'.repeat(barFilled)}${'░'.repeat(12 - barFilled)}]`;
  const isRadioPlaying = radioStatus === 'playing';
  const activeStation = radioStations.find((s) => s.url === radioUrl);

  const handleSubmitRadio = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = radioDraft.trim();
    if (!trimmed) return;
    onTick('confirm');
    onConnectRadio(trimmed);
  };

  const handleM3uFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseM3uPlaylist(String(reader.result ?? ''));
      if (parsed.length === 0) {
        onNotify('Nenhuma URL http/https válida encontrada no .M3U');
        return;
      }
      setRadioDraft(parsed[0].url);
      onLoadM3uStations(parsed, file.name);
      onTick('confirm');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Soundtrack Deck">
      <div className="modal-box wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>[F8] SOUNDTRACK DECK — AUDIO BAY</span>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar">
            X
          </button>
        </div>

        <div className="audio-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={sourceTab === 'ambient'}
            className={`audio-tab ${sourceTab === 'ambient' ? 'active' : ''}`}
            onClick={() => {
              onTick('tick');
              onChangeTab('ambient');
            }}
          >
            01 · AMBIENTE
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sourceTab === 'file'}
            className={`audio-tab ${sourceTab === 'file' ? 'active' : ''}`}
            onClick={() => {
              onTick('tick');
              onChangeTab('file');
            }}
          >
            02 · ARQUIVO
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sourceTab === 'radio'}
            className={`audio-tab ${sourceTab === 'radio' ? 'active' : ''}`}
            onClick={() => {
              onTick('tick');
              onChangeTab('radio');
            }}
          >
            03 · WEBRADIO
          </button>
        </div>

        <div className="modal-body">
          {sourceTab === 'ambient' && (
            <div className="audio-panel">
              <div className="audio-profile-box">
                <div className="audio-profile-title">{profile.label}</div>
                <div className="audio-profile-desc">{profile.description}</div>
                <div className="audio-status-line">
                  STATUS: <strong>{isAmbientPlaying ? 'REPRODUZINDO' : 'PARADO'}</strong>
                </div>
              </div>
              <div className="audio-btn-row">
                <button
                  type="button"
                  className={`cmd-btn primary ${isAmbientPlaying ? 'on' : ''}`}
                  onClick={onToggleAmbient}
                >
                  {isAmbientPlaying ? 'STOP AMBIENTE' : 'PLAY AMBIENTE'}
                </button>
              </div>
            </div>
          )}

          {sourceTab === 'file' && (
            <div className="audio-panel">
              <div className="audio-profile-box">
                <div className="audio-profile-title">
                  {fileName ? fileName : 'NENHUM CARTUCHO DE ÁUDIO'}
                </div>
                <div className="audio-profile-desc">
                  Suporta .mp3, .wav, .ogg, .m4a e .flac localmente (100% offline).
                </div>
                <div className="audio-status-line">
                  STATUS:{' '}
                  <strong>
                    {fileName ? (isFilePlaying ? 'REPRODUZINDO' : 'PAUSADO') : 'VAZIO'}
                  </strong>
                </div>
              </div>

              <div className="audio-btn-row">
                <button
                  type="button"
                  className="cmd-btn primary"
                  onClick={() => fileRef.current?.click()}
                >
                  CARREGAR MÚSICA
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="audio/*"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onSelectFile(file);
                      e.target.value = '';
                    }
                  }}
                />
                {fileName && (
                  <>
                    <button type="button" className="cmd-btn" onClick={onToggleFilePlay}>
                      {isFilePlaying ? 'PAUSE' : 'PLAY'}
                    </button>
                    <button
                      type="button"
                      className={`grid-toggle ${fileLoop ? 'on' : ''}`}
                      onClick={onToggleFileLoop}
                    >
                      LOOP {fileLoop ? 'ON' : 'OFF'}
                    </button>
                    <button type="button" className="cmd-btn" onClick={onEjectFile}>
                      EJETAR
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {sourceTab === 'radio' && (
            <div className="audio-panel">
              <form className="audio-radio-form" onSubmit={handleSubmitRadio}>
                <input
                  type="url"
                  className="field-input"
                  placeholder="https://servidor/stream.mp3 (MP3 / AAC / OGG)"
                  value={radioDraft}
                  onChange={(e) => setRadioDraft(e.target.value)}
                />
                <button type="submit" className="cmd-btn primary">
                  CONECTAR
                </button>
              </form>

              <div className="audio-btn-row">
                <button
                  type="button"
                  className="cmd-btn"
                  onClick={() => m3uRef.current?.click()}
                >
                  CARREGAR .M3U
                </button>
                <input
                  ref={m3uRef}
                  type="file"
                  accept=".m3u,.m3u8,audio/x-mpegurl,audio/mpegurl,text/plain"
                  style={{ display: 'none' }}
                  onChange={handleM3uFile}
                />
                {radioStations.length > 0 && (
                  <button
                    type="button"
                    className="cmd-btn"
                    onClick={() => {
                      onClearM3uStations();
                      onTick('page');
                    }}
                  >
                    LIMPAR LISTA ({radioStations.length})
                  </button>
                )}
              </div>

              <div className="audio-profile-box">
                <div className="audio-profile-title">
                  {activeStation ? activeStation.name : radioUrl || 'NENHUM STREAM CONECTADO'}
                </div>
                <div className="audio-profile-desc">
                  {radioStatus === 'error'
                    ? 'Não foi possível reproduzir este link. Verifique se é um stream direto (MP3/AAC/OGG).'
                    : 'Cole uma URL direta de webrádio ou carregue um arquivo de playlist .M3U / .M3U8.'}
                </div>
                <div className="audio-status-line">
                  STATUS: <strong>{RADIO_STATUS_LABELS[radioStatus]}</strong>
                </div>
              </div>

              {radioUrl && (
                <div className="audio-btn-row">
                  <button type="button" className="cmd-btn primary" onClick={onToggleRadioPlay}>
                    {isRadioPlaying ? 'PAUSE' : 'PLAY'}
                  </button>
                  <button
                    type="button"
                    className="cmd-btn"
                    onClick={() => {
                      setRadioDraft('');
                      onClearRadio();
                      onTick('page');
                    }}
                  >
                    LIMPAR
                  </button>
                </div>
              )}

              {radioStations.length > 0 && (
                <div className="radio-station-list" role="listbox" aria-label="Estações da playlist M3U">
                  {radioStations.map((station, idx) => {
                    const isCurrent = station.url === radioUrl;
                    return (
                      <button
                        key={`${station.url}-${idx}`}
                        type="button"
                        className={`radio-station-item ${isCurrent ? 'active' : ''}`}
                        onClick={() => {
                          setRadioDraft(station.url);
                          onTick('confirm');
                          onConnectRadio(station.url);
                        }}
                      >
                        <span className="dir-idx">{String(idx + 1).padStart(2, '0')}</span>
                        <span className="radio-station-name">{station.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="audio-volume-row">
            <label htmlFor="deck-volume">VOL</label>
            <input
              id="deck-volume"
              type="range"
              min={0}
              max={100}
              value={volPct}
              onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
            />
            <span className="audio-vol-text">
              {volBar} {String(volPct).padStart(3, '0')}%
            </span>
          </div>
        </div>

        <div className="modal-foot">
          <button type="button" className="cmd-btn primary" onClick={onClose}>
            FECHAR [ESC]
          </button>
        </div>
      </div>
    </div>
  );
};
