// Zvuky (syntetizované přes WebAudio – žádné soubory, funguje offline) a vibrace.
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { settingsStore } from './store/storage';

let ctx: AudioContext | null = null;
function ac() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

type Wave = OscillatorType;

function tone(freq: number, dur: number, type: Wave = 'sine', vol = 0.2, delay = 0, slideTo?: number) {
  const a = ac();
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function knock(vol = 0.35, freq = 900, dur = 0.06) {
  // krátký "dřevěný" klik = šum přes pásmový filtr
  const a = ac();
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = 1.5;
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}

export type Sfx = 'move' | 'capture' | 'check' | 'end' | 'win' | 'lose' | 'wrong' | 'right' | 'click' | 'castle' | 'premove';

const retro = () => ['retro', 'bloky'].includes(document.documentElement.dataset.theme ?? '');

export function sfx(kind: Sfx) {
  if (!settingsStore.get().sound) return;
  try {
    if (retro()) {
      const map: Record<Sfx, () => void> = {
        move: () => tone(440, 0.06, 'square', 0.08),
        castle: () => { tone(440, 0.05, 'square', 0.08); tone(660, 0.05, 'square', 0.08, 0.06); },
        capture: () => tone(220, 0.12, 'square', 0.1, 0, 110),
        check: () => { tone(880, 0.08, 'square', 0.08); tone(1100, 0.1, 'square', 0.08, 0.09); },
        end: () => [523, 659, 784].forEach((f, i) => tone(f, 0.12, 'square', 0.08, i * 0.1)),
        win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, 'square', 0.08, i * 0.1)),
        lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.18, 'square', 0.08, i * 0.15)),
        wrong: () => tone(150, 0.2, 'square', 0.08),
        right: () => { tone(660, 0.06, 'square', 0.08); tone(990, 0.1, 'square', 0.08, 0.07); },
        click: () => tone(1200, 0.02, 'square', 0.05),
        premove: () => tone(600, 0.03, 'square', 0.05),
      };
      map[kind]();
      return;
    }
    const map: Record<Sfx, () => void> = {
      move: () => knock(0.45, 1100),
      castle: () => { knock(0.4, 1100); setTimeout(() => knock(0.4, 1000), 90); },
      capture: () => { knock(0.7, 600, 0.09); },
      check: () => { knock(0.5, 1100); tone(880, 0.15, 'sine', 0.12, 0.02); },
      end: () => [523, 659, 784].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, i * 0.08)),
      win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, i * 0.09)),
      lose: () => [440, 370, 294].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, i * 0.14)),
      wrong: () => tone(180, 0.25, 'sawtooth', 0.06),
      right: () => { tone(784, 0.12, 'sine', 0.15); tone(1175, 0.2, 'sine', 0.12, 0.09); },
      click: () => knock(0.2, 2000, 0.03),
      premove: () => knock(0.2, 1600, 0.03),
    };
    map[kind]();
  } catch {
    /* audio nepodporováno */
  }
}

export function haptic(kind: 'light' | 'medium' | 'heavy' | 'success' | 'error') {
  if (!settingsStore.get().haptics) return;
  try {
    if (Capacitor.isNativePlatform()) {
      if (kind === 'success') Haptics.notification({ type: NotificationType.Success });
      else if (kind === 'error') Haptics.notification({ type: NotificationType.Error });
      else Haptics.impact({ style: kind === 'light' ? ImpactStyle.Light : kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Heavy });
    } else {
      navigator.vibrate?.(kind === 'light' ? 10 : kind === 'medium' ? 25 : kind === 'heavy' ? 40 : kind === 'success' ? [20, 40, 20] : [60, 30, 60]);
    }
  } catch {
    /* nic */
  }
}

/** Zvuk + vibrace podle tahu */
export function moveFx(o: { capture?: boolean; check?: boolean; castle?: boolean }) {
  if (o.check) {
    sfx('check');
    haptic('medium');
  } else if (o.capture) {
    sfx('capture');
    haptic('medium');
  } else if (o.castle) {
    sfx('castle');
    haptic('light');
  } else {
    sfx('move');
    haptic('light');
  }
}
