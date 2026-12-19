import type { ToastTone } from '../components/ActionToast';

let sharedAudioCtx: AudioContext | null = null;
let alarmGainNode: GainNode | null = null;
let alarmTimeoutIds: number[] = [];
let alarmOscillators: OscillatorNode[] = [];

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function unlockAudio(): void {
  getAudioContext();
}

function playTone(
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  peakGain: number,
  type: OscillatorType = 'sine',
  delaySec: number = 0,
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  } catch {
    // Ignore audio context errors
  }
}

/**
 * Refined studio damped tactile click for general buttons & chips.
 */
export function playClickSound(): void {
  playTone(680, 290, 0.04, 0.038, 'sine', 0);
  playTone(1360, 620, 0.022, 0.014, 'triangle', 0);
}

/**
 * Ascending pitched note for 1-5 confidence selections.
 */
export function playConfidenceSound(level: number): void {
  const base = 360 + Math.min(5, Math.max(1, level)) * 75;
  playTone(base, base * 1.04, 0.075, 0.042, 'sine', 0);
}

/**
 * Soft smooth descending tap for Close / Cross / Cancel / Dismiss buttons.
 */
export function playCloseSound(): void {
  playTone(460, 260, 0.09, 0.042, 'sine', 0);
  playTone(310, 190, 0.1, 0.025, 'sine', 0.035);
}

/**
 * Crisp upward two-note pluck for Edit actions.
 */
export function playEditSound(): void {
  playTone(480, 520, 0.07, 0.042, 'sine', 0);
  playTone(680, 720, 0.1, 0.045, 'sine', 0.05);
}

/**
 * Clean switch tick-ping for Tabs & Toggles.
 */
export function playTabSound(): void {
  playTone(620, 660, 0.06, 0.035, 'sine', 0);
  playTone(930, 930, 0.075, 0.02, 'triangle', 0.025);
}

/**
 * Ascending focus pulse when starting or resuming timer.
 */
export function playTimerStartSound(): void {
  playTone(440, 440, 0.12, 0.05, 'sine', 0);
  playTone(554.37, 554.37, 0.14, 0.05, 'sine', 0.055);
  playTone(659.25, 659.25, 0.2, 0.055, 'sine', 0.11);
}

/**
 * Gentle descending rest tone when pausing timer.
 */
export function playTimerPauseSound(): void {
  playTone(587.33, 550, 0.1, 0.045, 'sine', 0);
  playTone(440, 415, 0.15, 0.045, 'sine', 0.065);
}

/**
 * Crisp rewind sweep when resetting timer or filters.
 */
export function playResetSound(): void {
  playTone(540, 340, 0.08, 0.04, 'triangle', 0);
  playTone(420, 480, 0.1, 0.035, 'sine', 0.06);
}

/**
 * Warm studio chime for opening Settings.
 */
export function playSettingsSound(): void {
  playTone(440, 440, 0.15, 0.05, 'sine', 0);
  playTone(659.25, 659.25, 0.18, 0.05, 'sine', 0.055);
  playTone(880, 880, 0.22, 0.04, 'sine', 0.11);
}

export function playNotificationSound(tone: ToastTone): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  switch (tone) {
    case 'session-add':
    case 'timer-save':
      playTone(523.25, 523.25, 0.14, 0.05, 'sine', 0);
      playTone(659.25, 659.25, 0.16, 0.05, 'sine', 0.06);
      playTone(783.99, 783.99, 0.24, 0.05, 'sine', 0.12);
      break;
    case 'session-edit':
      playTone(587.33, 587.33, 0.12, 0.05, 'sine', 0);
      playTone(739.99, 739.99, 0.18, 0.05, 'sine', 0.065);
      break;
    case 'session-delete':
    case 'clear':
    case 'exam-delete':
      playTone(392, 370, 0.13, 0.05, 'triangle', 0);
      playTone(293.66, 261.63, 0.2, 0.05, 'triangle', 0.07);
      break;
    case 'session-undo':
      playTone(440, 440, 0.1, 0.045, 'sine', 0);
      playTone(587.33, 587.33, 0.18, 0.05, 'sine', 0.055);
      break;
    case 'goal-update':
      // Liquid bubble-like upward cascade
      playTone(440, 523.25, 0.11, 0.045, 'sine', 0);
      playTone(587.33, 698.46, 0.13, 0.045, 'sine', 0.055);
      playTone(783.99, 987.77, 0.2, 0.045, 'sine', 0.11);
      break;
    case 'theme-dark':
      playTone(493.88, 440, 0.14, 0.045, 'sine', 0);
      playTone(329.63, 311.13, 0.22, 0.045, 'sine', 0.07);
      break;
    case 'theme-light':
      playTone(392, 440, 0.12, 0.045, 'sine', 0);
      playTone(587.33, 659.25, 0.22, 0.05, 'sine', 0.065);
      break;
    case 'demo-on':
    case 'demo-off':
    case 'reset':
      playTone(440, 440, 0.11, 0.045, 'sine', 0);
      playTone(554.37, 554.37, 0.13, 0.045, 'sine', 0.055);
      playTone(659.25, 659.25, 0.2, 0.05, 'sine', 0.11);
      break;
    case 'sound-on':
      playTone(523.25, 523.25, 0.12, 0.05, 'sine', 0);
      playTone(783.99, 783.99, 0.2, 0.05, 'sine', 0.06);
      break;
    case 'sound-off':
      break;
    case 'export':
      playTone(587.33, 587.33, 0.12, 0.045, 'sine', 0);
      playTone(880, 880, 0.2, 0.045, 'sine', 0.06);
      break;
    case 'exam-add':
      playTone(493.88, 493.88, 0.12, 0.045, 'sine', 0);
      playTone(659.25, 659.25, 0.18, 0.05, 'sine', 0.06);
      break;
    case 'streak':
      playTone(523.25, 523.25, 0.11, 0.045, 'sine', 0);
      playTone(659.25, 659.25, 0.12, 0.045, 'sine', 0.05);
      playTone(783.99, 783.99, 0.14, 0.045, 'sine', 0.1);
      playTone(1046.5, 1046.5, 0.22, 0.045, 'sine', 0.15);
      break;
  }
}

export function stopTimerCompleteSound(): void {
  for (const id of alarmTimeoutIds) {
    window.clearTimeout(id);
  }
  alarmTimeoutIds = [];

  const ctx = sharedAudioCtx;
  if (ctx && alarmGainNode) {
    try {
      const now = ctx.currentTime;
      alarmGainNode.gain.cancelScheduledValues(now);
      alarmGainNode.gain.setValueAtTime(Math.max(0.0001, alarmGainNode.gain.value), now);
      alarmGainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    } catch {
      // Ignore audio stop errors
    }
  }

  const oldOscs = alarmOscillators;
  alarmOscillators = [];
  window.setTimeout(() => {
    for (const osc of oldOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already-stopped oscillator
      }
    }
  }, 150);
}

/**
 * Plays a sustained ~45-second aesthetic harmonic chime cascade when a focus timer completes.
 * Can be stopped immediately at any time via stopTimerCompleteSound().
 */
export function playTimerCompleteSound(): void {
  stopTimerCompleteSound();
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.setValueAtTime(3200, ctx.currentTime);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(1, ctx.currentTime);
    masterFilter.connect(masterGain);
    masterGain.connect(ctx.destination);
    alarmGainNode = masterGain;

    const triggerSwell = () => {
      if (!sharedAudioCtx || alarmGainNode !== masterGain) return;
      const now = sharedAudioCtx.currentTime;
      const voices: { freq: number; delay: number; dur: number; peak: number; type: OscillatorType }[] = [
        { freq: 261.63, delay: 0.0, dur: 2.5, peak: 0.14, type: 'triangle' },
        { freq: 523.25, delay: 0.05, dur: 2.4, peak: 0.13, type: 'sine' },
        { freq: 659.25, delay: 0.16, dur: 2.3, peak: 0.11, type: 'sine' },
        { freq: 783.99, delay: 0.28, dur: 2.2, peak: 0.1, type: 'sine' },
        { freq: 987.77, delay: 0.4, dur: 2.1, peak: 0.085, type: 'sine' },
        { freq: 1046.5, delay: 0.54, dur: 2.1, peak: 0.1, type: 'sine' },
      ];

      for (const v of voices) {
        const start = now + v.delay;
        const osc = sharedAudioCtx.createOscillator();
        const gain = sharedAudioCtx.createGain();
        osc.type = v.type;
        osc.frequency.setValueAtTime(v.freq, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(v.peak, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + v.dur);

        osc.connect(gain);
        gain.connect(masterFilter);
        osc.start(start);
        osc.stop(start + v.dur + 0.05);
        alarmOscillators.push(osc);
      }
    };

    // Play 16 gentle cascading swells (~44 seconds total)
    const totalCycles = 16;
    const cycleGapMs = 2750;
    for (let i = 0; i < totalCycles; i += 1) {
      if (i === 0) {
        triggerSwell();
      } else {
        const id = window.setTimeout(triggerSwell, i * cycleGapMs);
        alarmTimeoutIds.push(id);
      }
    }

    const endCleanupId = window.setTimeout(() => {
      stopTimerCompleteSound();
    }, totalCycles * cycleGapMs + 500);
    alarmTimeoutIds.push(endCleanupId);
  } catch {
    // Ignore audio context errors
  }
}
