import { useCallback } from 'react';
import { sessionStore, useSessionStore } from '../state/useSessionStore';
import type { RarityTier } from '../types/photobooth';

type WebkitWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  if (!sharedAudioCtx) {
    const AudioCtx =
      window.AudioContext || (window as unknown as WebkitWindow).webkitAudioContext;
    if (!AudioCtx) return null;
    sharedAudioCtx = new AudioCtx();
  }

  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {
      // Ignore browser autoplay policy error until user interaction
    });
  }

  return sharedAudioCtx;
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    output[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function scheduleTone(
  ctx: AudioContext,
  options: {
    freq: number;
    endFreq?: number;
    startTime: number;
    duration: number;
    gain: number;
    type?: OscillatorType;
  }
) {
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();

  osc.type = options.type ?? 'sine';
  osc.frequency.setValueAtTime(options.freq, options.startTime);
  if (options.endFreq && options.endFreq !== options.freq) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, options.endFreq),
      options.startTime + options.duration
    );
  }

  gainNode.gain.setValueAtTime(0.0001, options.startTime);
  gainNode.gain.linearRampToValueAtTime(options.gain, options.startTime + 0.012);
  gainNode.gain.exponentialRampToValueAtTime(
    0.0001,
    options.startTime + options.duration
  );

  osc.connect(gainNode);
  gainNode.connect(ctx.destination);

  osc.start(options.startTime);
  osc.stop(options.startTime + options.duration + 0.02);
}

export function useAudio() {
  const isMuted = useSessionStore((s) => s.isMuted);
  const toggleMute = useSessionStore((s) => s.toggleMute);

  const canPlay = useCallback((): AudioContext | null => {
    if (sessionStore.getState().isMuted) return null;
    return getAudioContext();
  }, []);

  /** Subtle tactile UI click */
  const playTap = useCallback(() => {
    const ctx = canPlay();
    if (!ctx) return;

    const now = ctx.currentTime;
    scheduleTone(ctx, {
      freq: 460,
      endFreq: 210,
      startTime: now,
      duration: 0.032,
      gain: 0.04,
      type: 'sine',
    });
  }, [canPlay]);

  /** Soft bubble pop for adding stickers, undo/redo, or swapping slots */
  const playPop = useCallback(() => {
    const ctx = canPlay();
    if (!ctx) return;

    const now = ctx.currentTime;
    scheduleTone(ctx, {
      freq: 340,
      endFreq: 620,
      startTime: now,
      duration: 0.065,
      gain: 0.06,
      type: 'sine',
    });
  }, [canPlay]);

  /** Camera timer countdown beep (3..2..1.. + higher final cue) */
  const playCountdownBeep = useCallback(
    (isFinal: boolean = false) => {
      const ctx = canPlay();
      if (!ctx) return;

      const now = ctx.currentTime;
      if (isFinal) {
        scheduleTone(ctx, {
          freq: 880,
          startTime: now,
          duration: 0.14,
          gain: 0.09,
          type: 'triangle',
        });
        scheduleTone(ctx, {
          freq: 1320,
          startTime: now + 0.02,
          duration: 0.16,
          gain: 0.06,
          type: 'sine',
        });
      } else {
        scheduleTone(ctx, {
          freq: 660,
          startTime: now,
          duration: 0.095,
          gain: 0.08,
          type: 'triangle',
        });
      }
    },
    [canPlay]
  );

  /** Crisp mirrorless camera shutter click (dual-curtain noise + body thump) */
  const playShutter = useCallback(() => {
    const ctx = canPlay();
    if (!ctx) return;

    const now = ctx.currentTime;

    // First curtain snap
    const noise1 = ctx.createBufferSource();
    noise1.buffer = createNoiseBuffer(ctx, 0.035);
    const filter1 = ctx.createBiquadFilter();
    filter1.type = 'bandpass';
    filter1.frequency.setValueAtTime(2200, now);
    filter1.Q.setValueAtTime(1.4, now);

    const gain1 = ctx.createGain();
    gain1.gain.setValueAtTime(0.18, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

    noise1.connect(filter1);
    filter1.connect(gain1);
    gain1.connect(ctx.destination);
    noise1.start(now);

    // Second curtain release click (38ms later)
    const noise2 = ctx.createBufferSource();
    noise2.buffer = createNoiseBuffer(ctx, 0.028);
    const filter2 = ctx.createBiquadFilter();
    filter2.type = 'bandpass';
    filter2.frequency.setValueAtTime(3100, now + 0.038);
    filter2.Q.setValueAtTime(1.8, now + 0.038);

    const gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(0.13, now + 0.038);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    noise2.connect(filter2);
    filter2.connect(gain2);
    gain2.connect(ctx.destination);
    noise2.start(now + 0.038);

    // Soft tactile mechanical thump
    scheduleTone(ctx, {
      freq: 165,
      endFreq: 52,
      startTime: now,
      duration: 0.055,
      gain: 0.12,
      type: 'sine',
    });
  }, [canPlay]);

  /** Subtle rising pulse during Gacha anticipation shake */
  const playGachaTick = useCallback(
    (progress: number = 0.5) => {
      const ctx = canPlay();
      if (!ctx) return;

      const clamped = Math.max(0, Math.min(1, progress));
      const now = ctx.currentTime;
      scheduleTone(ctx, {
        freq: 210 + clamped * 240,
        endFreq: 160 + clamped * 180,
        startTime: now,
        duration: 0.05,
        gain: 0.05 + clamped * 0.03,
        type: 'triangle',
      });
    },
    [canPlay]
  );

  /** Sparkle burst cue before 3D card flip */
  const playGachaBurst = useCallback(() => {
    const ctx = canPlay();
    if (!ctx) return;

    const now = ctx.currentTime;
    const shimmer = ctx.createBufferSource();
    shimmer.buffer = createNoiseBuffer(ctx, 0.22);

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.setValueAtTime(3600, now);

    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.001, now);
    shimmerGain.gain.linearRampToValueAtTime(0.11, now + 0.03);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    shimmer.connect(highpass);
    highpass.connect(shimmerGain);
    shimmerGain.connect(ctx.destination);
    shimmer.start(now);

    scheduleTone(ctx, {
      freq: 320,
      endFreq: 760,
      startTime: now,
      duration: 0.12,
      gain: 0.08,
      type: 'sine',
    });
  }, [canPlay]);

  /** Musical Gacha Reveal chime tailored to rarity tier */
  const playGachaReveal = useCallback(
    (rarity: RarityTier) => {
      const ctx = canPlay();
      if (!ctx) return;

      const now = ctx.currentTime;
      const notesByRarity: Record<RarityTier, number[]> = {
        // Warm C5 -> G5
        common: [523.25, 783.99],
        // Cmaj7 crystalline arpeggio: C5 -> E5 -> G5 -> B5
        rare: [523.25, 659.25, 783.99, 987.77],
        // Dmaj9 prismatic chime: D5 -> F#5 -> A5 -> C#6 -> E6
        epic: [587.33, 739.99, 880.0, 1108.73, 1318.51],
        // Celestial Lydian SSR cascade: C5 -> E5 -> G5 -> B5 -> D6 -> F#6 -> G6
        ssr: [523.25, 659.25, 783.99, 987.77, 1174.66, 1479.98, 1567.98],
      };

      const notes = notesByRarity[rarity];
      const stepSec = rarity === 'ssr' ? 0.062 : 0.075;

      notes.forEach((freq, idx) => {
        const isLast = idx === notes.length - 1;
        const start = now + idx * stepSec;
        const duration = isLast ? 0.55 : 0.26;

        scheduleTone(ctx, {
          freq,
          startTime: start,
          duration,
          gain: isLast ? 0.1 : 0.075,
          type: rarity === 'common' ? 'triangle' : 'sine',
        });

        // Delicate octave harmonic bell shimmer for Epic & SSR
        if (rarity === 'epic' || rarity === 'ssr') {
          scheduleTone(ctx, {
            freq: freq * 2,
            startTime: start + 0.01,
            duration: duration * 0.75,
            gain: 0.026,
            type: 'sine',
          });
        }
      });
    },
    [canPlay]
  );

  return {
    isMuted,
    toggleMute,
    playTap,
    playPop,
    playCountdownBeep,
    playShutter,
    playGachaTick,
    playGachaBurst,
    playGachaReveal,
  };
}
