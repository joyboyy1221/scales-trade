'use client';

let sharedCtx: AudioContext | null = null;
let sfxEnabled = true;

export function isSfxEnabled(): boolean {
  return sfxEnabled;
}

export function setSfxEnabledState(next: boolean): void {
  sfxEnabled = next;
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) sharedCtx = new AudioCtx();
  }
  if (sharedCtx && sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

/**
 * Plays a sharp tactile arcade button press + deadpan "lizard" meme vocalization.
 */
export function playLizardMemeSound(guardActive = false): void {
  if (!sfxEnabled) return;
  const ctx = getCtx();
  if (ctx) {
    const now = ctx.currentTime;
    // Mechanical switch click
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = guardActive ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(guardActive ? 680 : 290, now);
    osc.frequency.exponentialRampToValueAtTime(guardActive ? 1040 : 120, now + 0.065);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  // Deadpan "lizard." TTS meme cue (rapid mash cancels prior queued utterance)
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(guardActive ? 'safe.' : 'lizard.');
      utter.rate = guardActive ? 1.25 : 1.18;
      utter.pitch = guardActive ? 1.1 : 0.92;
      utter.volume = 0.85;
      window.speechSynthesis.speak(utter);
    } catch {
      // Speech synthesis optional
    }
  }
}

export function playWarningBeep(): void {
  if (!sfxEnabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [440, 310].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now + i * 0.09);
    gain.gain.setValueAtTime(0.08, now + i * 0.09);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.09);
    osc.stop(now + i * 0.09 + 0.085);
  });
}

export function playGlassShatterSound(): void {
  if (!sfxEnabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [1620, 1180, 740, 420].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now + i * 0.025);
    osc.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 0.45), now + i * 0.025 + 0.07);
    gain.gain.setValueAtTime(0.06, now + i * 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.025 + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.025);
    osc.stop(now + i * 0.025 + 0.08);
  });
}

/** Crisp Win95 / Game Boy tactile UI button click */
export function playClickSound(): void {
  if (!sfxEnabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(920, now);
  osc.frequency.exponentialRampToValueAtTime(420, now + 0.024);
  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.03);
}

/** Light 2-note pixel navigation blip for links and tabs */
export function playNavSound(): void {
  if (!sfxEnabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [540, 780].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + i * 0.032);
    gain.gain.setValueAtTime(0.055, now + i * 0.032);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.032 + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.032);
    osc.stop(now + i * 0.032 + 0.05);
  });
}

/** Crisp two-tone switch sound for theme / guard / FX toggles */
export function playToggleSound(active = true): void {
  if (!sfxEnabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const seq = active ? [480, 720] : [640, 390];
  seq.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + i * 0.035);
    gain.gain.setValueAtTime(0.06, now + i * 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.035 + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.035);
    osc.stop(now + i * 0.035 + 0.055);
  });
}

/** Bright 3-note coin chime for quotes, copies, shouts & repairs */
export function playSuccessSound(): void {
  if (!sfxEnabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + i * 0.048);
    gain.gain.setValueAtTime(0.065, now + i * 0.048);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.048 + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.048);
    osc.stop(now + i * 0.048 + 0.085);
  });
}

export interface RadioTrack {
  title: string;
  bpm: number;
  notes: number[];
  wave?: OscillatorType;
}

export const RADIO_TRACKS: RadioTrack[] = [
  {
    title: 'lofi_lizard.mod',
    bpm: 112,
    wave: 'triangle',
    notes: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 349.23],
  },
  {
    title: 'cold_blooded_8bit.sid',
    bpm: 132,
    wave: 'square',
    notes: [220.0, 261.63, 329.63, 440.0, 392.0, 329.63, 293.66, 246.94],
  },
  {
    title: 'gecko_crt_wave.xm',
    bpm: 98,
    wave: 'sine',
    notes: [196.0, 246.94, 293.66, 369.99, 329.63, 293.66, 246.94, 220.0],
  },
  {
    title: 'midnight_jup_swap.mod',
    bpm: 104,
    wave: 'triangle',
    notes: [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 261.63],
  },
  {
    title: 'neon_slippage_blues.s3m',
    bpm: 88,
    wave: 'sine',
    notes: [220.0, 261.63, 293.66, 311.13, 329.63, 392.0, 329.63, 261.63],
  },
  {
    title: 'nvdax_after_hours.xm',
    bpm: 118,
    wave: 'triangle',
    notes: [246.94, 329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 329.63],
  },
  {
    title: 'pumpswap_rug_sprint.it',
    bpm: 148,
    wave: 'square',
    notes: [329.63, 311.13, 293.66, 261.63, 329.63, 392.0, 493.88, 392.0],
  },
  {
    title: 'meteora_dlmm_chill.mod',
    bpm: 94,
    wave: 'sine',
    notes: [261.63, 293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 293.66],
  },
  {
    title: 'win95_modem_dreams.sid',
    bpm: 124,
    wave: 'triangle',
    notes: [349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0],
  },
  {
    title: 'sandwich_bot_chase.xm',
    bpm: 142,
    wave: 'sawtooth',
    notes: [220.0, 293.66, 329.63, 440.0, 415.3, 329.63, 293.66, 220.0],
  },
  {
    title: 'emerald_phosphor_rain.mod',
    bpm: 84,
    wave: 'sine',
    notes: [174.61, 220.0, 261.63, 329.63, 349.23, 329.63, 261.63, 220.0],
  },
  {
    title: 'solana_slot_400ms.it',
    bpm: 138,
    wave: 'square',
    notes: [261.63, 392.0, 329.63, 523.25, 392.0, 659.25, 523.25, 392.0],
  },
  {
    title: 'orca_whirlpool_glide.s3m',
    bpm: 108,
    wave: 'triangle',
    notes: [196.0, 261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 261.63],
  },
  {
    title: 'sandwich_shield_anthem.sid',
    bpm: 128,
    wave: 'square',
    notes: [293.66, 369.99, 440.0, 587.33, 523.25, 440.0, 369.99, 293.66],
  },
  {
    title: 'weekend_rwa_gap.mod',
    bpm: 115,
    wave: 'triangle',
    notes: [246.94, 293.66, 369.99, 440.0, 493.88, 440.0, 369.99, 293.66],
  },
  {
    title: 'cyber_zine_arcade.xm',
    bpm: 136,
    wave: 'square',
    notes: [329.63, 392.0, 493.88, 659.25, 587.33, 493.88, 392.0, 329.63],
  },
  {
    title: 'bonk_bunker_groove.it',
    bpm: 120,
    wave: 'sawtooth',
    notes: [196.0, 233.08, 293.66, 349.23, 392.0, 349.23, 293.66, 233.08],
  },
  {
    title: 'scale_weight_finale.sid',
    bpm: 102,
    wave: 'triangle',
    notes: [261.63, 329.63, 440.0, 523.25, 493.88, 392.0, 329.63, 293.66],
  },
];

export class GeckoRadioSynth {
  private timer: number | null = null;
  private step = 0;

  start(
    trackIndex: number,
    volume: number,
    onStep?: (eqHeights: number[]) => void,
    onTrackCycle?: () => void
  ): void {
    this.stop();
    this.step = 0;
    const track = RADIO_TRACKS[trackIndex % RADIO_TRACKS.length];
    const stepMs = Math.round((60 / track.bpm / 2) * 1000);

    this.timer = window.setInterval(() => {
      const ctx = getCtx();
      const freq = track.notes[this.step % track.notes.length];
      if (ctx && volume > 0) {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = this.step % 4 === 0 ? (track.wave || 'square') : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.05 * volume, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + stepMs / 1000);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + stepMs / 1000);

        // Subtle octave bass pulse on beat
        if (this.step % 2 === 0) {
          const bassOsc = ctx.createOscillator();
          const bassGain = ctx.createGain();
          bassOsc.type = 'sine';
          bassOsc.frequency.setValueAtTime(freq / 2, now);
          bassGain.gain.setValueAtTime(0.035 * volume, now);
          bassGain.gain.exponentialRampToValueAtTime(0.0008, now + stepMs / 1000);
          bassOsc.connect(bassGain);
          bassGain.connect(ctx.destination);
          bassOsc.start(now);
          bassOsc.stop(now + stepMs / 1000);
        }
      }
      if (onStep) {
        const bars = Array.from({ length: 10 }, (_, idx) => {
          const v = ((Math.sin(this.step * 0.9 + idx * 1.1) + 1) / 2) * 85 + 15;
          return Math.round(v);
        });
        onStep(bars);
      }
      this.step += 1;
      if (onTrackCycle && this.step >= 32) {
        onTrackCycle();
      }
    }, stepMs);
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }
}

