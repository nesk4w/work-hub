export interface AmbientProfile {
  id: string;
  label: string;
  description: string;
  padFreqs: number[];
  notes: number[];
  wave: OscillatorType;
  padWave: OscillatorType;
  cutoff: number;
  intervalMs: number;
  noteDur: number;
  noteGain: number;
  padGain: number;
}

export const AMBIENT_PROFILES: Record<string, AmbientProfile> = {
  ambar: {
    id: 'ambar',
    label: 'AMBAR — Analog Synth',
    description: 'Pad quente de fósforo + arpejo sci-fi anos 80',
    padFreqs: [110, 164.81, 220],
    notes: [220, 261.63, 329.63, 392, 329.63, 293.66],
    wave: 'triangle',
    padWave: 'sawtooth',
    cutoff: 520,
    intervalMs: 1450,
    noteDur: 1.6,
    noteGain: 0.045,
    padGain: 0.032,
  },
  papel: {
    id: 'papel',
    label: 'PAPEL — Minimal Air',
    description: 'Notas pentatônicas espaçadas e suaves',
    padFreqs: [130.81, 196],
    notes: [261.63, 293.66, 329.63, 392, 440, 523.25],
    wave: 'sine',
    padWave: 'sine',
    cutoff: 900,
    intervalMs: 2200,
    noteDur: 2.6,
    noteGain: 0.035,
    padGain: 0.018,
  },
  cryo: {
    id: 'cryo',
    label: 'CRYO — Glacial Drone',
    description: 'Quintas cristalinas frias e harmônicos agudos',
    padFreqs: [146.83, 220, 293.66],
    notes: [440, 587.33, 659.25, 440, 523.25],
    wave: 'sine',
    padWave: 'triangle',
    cutoff: 760,
    intervalMs: 2050,
    noteDur: 2.8,
    noteGain: 0.03,
    padGain: 0.028,
  },
  oliva: {
    id: 'oliva',
    label: 'OLIVA — Retro LCD Pulse',
    description: 'Pulso chip minimalista estilo console portátil',
    padFreqs: [98, 146.83],
    notes: [196, 246.94, 293.66, 392, 293.66, 246.94],
    wave: 'square',
    padWave: 'triangle',
    cutoff: 620,
    intervalMs: 680,
    noteDur: 0.28,
    noteGain: 0.018,
    padGain: 0.022,
  },
  sinal: {
    id: 'sinal',
    label: 'SINAL — Darkwave Pulse',
    description: 'Grave pulsante e arpejo menor sintético',
    padFreqs: [82.41, 123.47, 164.81],
    notes: [164.81, 196, 246.94, 329.63, 246.94, 220],
    wave: 'sawtooth',
    padWave: 'sawtooth',
    cutoff: 440,
    intervalMs: 560,
    noteDur: 0.42,
    noteGain: 0.028,
    padGain: 0.03,
  },
  base: {
    id: 'base',
    label: 'BASE — Neutral Hum',
    description: 'Tom neutro minimalista de console',
    padFreqs: [110, 165],
    notes: [220, 330],
    wave: 'sine',
    padWave: 'sine',
    cutoff: 480,
    intervalMs: 2400,
    noteDur: 2.2,
    noteGain: 0.025,
    padGain: 0.02,
  },
};

export function getAmbientProfile(themeId: string | null): AmbientProfile {
  if (!themeId) return AMBIENT_PROFILES.base;
  return AMBIENT_PROFILES[themeId.toLowerCase()] ?? AMBIENT_PROFILES.ambar;
}

class AmbientSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private padGain: GainNode | null = null;
  private arpTimer: number | null = null;
  private noteIdx = 0;
  private volume = 0.45;
  private playing = false;
  private currentThemeId = 'ambar';

  private ensureContext(): AudioContext | null {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.78;
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 520;
      this.filter.Q.value = 1.1;
      this.filter.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  private clearNodes() {
    if (this.arpTimer !== null) {
      window.clearInterval(this.arpTimer);
      this.arpTimer = null;
    }
    this.padOscs.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore already stopped
      }
    });
    this.padOscs = [];
    if (this.padGain) {
      try {
        this.padGain.disconnect();
      } catch {
        // ignore
      }
      this.padGain = null;
    }
  }

  private buildVoice(profile: AmbientProfile) {
    if (!this.ctx || !this.filter) return;
    this.clearNodes();
    this.noteIdx = 0;

    const now = this.ctx.currentTime;
    this.filter.frequency.setTargetAtTime(profile.cutoff, now, 0.4);

    this.padGain = this.ctx.createGain();
    this.padGain.gain.setValueAtTime(0.0001, now);
    this.padGain.gain.linearRampToValueAtTime(profile.padGain, now + 0.9);
    this.padGain.connect(this.filter);

    profile.padFreqs.forEach((freq, i) => {
      if (!this.ctx || !this.padGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = profile.padWave;
      osc.frequency.value = freq;
      osc.detune.value = (i - 1) * 5;
      osc.connect(this.padGain);
      osc.start(now);
      this.padOscs.push(osc);
    });

    const playStep = () => {
      if (!this.ctx || !this.filter || !this.playing) return;
      const t = this.ctx.currentTime;
      const freq = profile.notes[this.noteIdx % profile.notes.length];
      this.noteIdx += 1;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = profile.wave;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(profile.noteGain, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + profile.noteDur);

      osc.connect(gain);
      gain.connect(this.filter);
      osc.start(t);
      osc.stop(t + profile.noteDur + 0.05);
    };

    playStep();
    this.arpTimer = window.setInterval(playStep, profile.intervalMs);
  }

  public start(themeId: string | null) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.currentThemeId = themeId ?? 'base';
    this.playing = true;
    const profile = getAmbientProfile(this.currentThemeId);
    this.buildVoice(profile);
    this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
    this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.volume), ctx.currentTime, 0.25);
  }

  public stop() {
    this.playing = false;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.18);
    }
    window.setTimeout(() => {
      if (!this.playing) this.clearNodes();
    }, 320);
  }

  public setTheme(themeId: string | null) {
    const next = themeId ?? 'base';
    if (next === this.currentThemeId) return;
    this.currentThemeId = next;
    if (this.playing && this.ctx) {
      this.buildVoice(getAmbientProfile(next));
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain && this.playing) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.volume), this.ctx.currentTime, 0.08);
    }
  }
}

export const ambientSynth = new AmbientSynthEngine();
