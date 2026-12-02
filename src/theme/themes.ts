import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import type { Text } from '../i18n';
import type { CustomTheme } from '../store/storage';

// Styly aplikace. Každý styl mění barvy appky, šachovnici, figurky, fonty a humor.
export interface BoardColors {
  id: string;
  name: string;
  light: string;
  dark: string;
  /** zvýraznění posledního tahu [světlé pole, tmavé pole] */
  hl: [string, string];
}

type Labels = { undo: string; hint: string; flip: string; more: string; title?: string; footer?: string };

/** Jak se styl odemyká (nic = odemčený hned) */
export type Unlock =
  | { type: 'achievement'; id: string }
  | { type: 'campaign'; step: number };

export interface Theme {
  id: string;
  name: Text;
  kind: 'serious' | 'funny' | 'custom';
  desc: Text;
  font: string;
  displayFont: string;
  colors: {
    bg: string;
    surface: string;
    surface2: string;
    bar: string;
    border: string;
    text: string;
    muted: string;
    soft: string;
    accent: string;
    accentText: string;
    accentShadow: string;
    link: string;
    danger: string;
  };
  board: string; // id šachovnice
  pieces: string; // id sady figurek
  labels: { cs: Labels; en: Labels };
  /** Funny styly: bot kecá v bublině; seriózní: komentář hodnocení pozice */
  chatty: boolean;
  unlock?: Unlock;
}

export const BOARDS: BoardColors[] = [
  { id: 'klasik', name: 'Klasik', light: '#E9E4D4', dark: '#7A9A5C', hl: ['#F2E27A', '#C3B744'] },
  { id: 'velmistr', name: 'Velmistr', light: '#E6DCC3', dark: '#8C7A55', hl: ['#E8C97A', '#B8954A'] },
  { id: 'drevo', name: 'Dřevo', light: '#E8C99B', dark: '#A0693B', hl: ['#F0D77A', '#C79A3A'] },
  { id: 'geometrie', name: 'Geometrie', light: '#F4F1E8', dark: '#D9D4C7', hl: ['#F3E08A', '#DCC765'] },
  { id: 'kresleny', name: 'Kreslený', light: '#FFE88A', dark: '#FF9BC4', hl: ['#9EE6FF', '#9EE6FF'] },
  { id: 'retro', name: 'Retro', light: '#1F7A3A', dark: '#0E3A1A', hl: ['#6B6A1A', '#6B6A1A'] },
  { id: 'neon', name: 'Neon', light: '#1D1236', dark: '#120A22', hl: ['#4A1F6B', '#3A1656'] },
  { id: 'anime', name: 'Sakura', light: '#FFE4F0', dark: '#C9A7E8', hl: ['#FFF3A8', '#E9D27A'] },
  { id: 'halloween', name: 'Halloween', light: '#3B2A4D', dark: '#1C1426', hl: ['#7A4A1E', '#5A3416'] },
  { id: 'vanoce', name: 'Vánoce', light: '#F7F3EA', dark: '#C84B4B', hl: ['#F5D76E', '#C9A93A'] },
  { id: 'bloky', name: 'Bloky', light: '#7CBD4A', dark: '#8B5E3C', hl: ['#D6D05A', '#A89A3A'] },
  { id: 'kostky', name: 'Kostky', light: '#F2F2F2', dark: '#0055BF', hl: ['#FFE066', '#3D8BFF'] },
  { id: 'vesmir', name: 'Vesmír', light: '#2A2F5A', dark: '#14173A', hl: ['#4E3F8A', '#3A2E70'] },
];

const L = (undo: string, hint: string, flip: string, more: string, extra: Partial<Labels> = {}): Labels => ({ undo, hint, flip, more, ...extra });
const STD = { cs: L('Zpět', 'Nápověda', 'Otočit', 'Více'), en: L('Undo', 'Hint', 'Flip', 'More') };

export const THEMES: Theme[] = [
  {
    id: 'klasik', name: { cs: 'Klasik', en: 'Classic' }, kind: 'serious', desc: { cs: 'Tmavá appka, zelená šachovnice. Jako doma.', en: 'Dark app, green board. Feels like home.' },
    font: "'Nunito Sans', sans-serif", displayFont: "'Nunito Sans', sans-serif",
    colors: { bg: '#23262A', surface: '#2E3237', surface2: '#3A3F45', bar: '#1B1E21', border: '#33373C', text: '#F2F2F0', muted: '#A9AFB6', soft: '#C9CED4', accent: '#6DBF4B', accentText: '#12240B', accentShadow: '#3E7A27', link: '#9BD67E', danger: '#E07A6A' },
    board: 'klasik', pieces: 'klasik', chatty: false, labels: STD,
  },
  {
    id: 'velmistr', name: { cs: 'Velmistr', en: 'Grandmaster' }, kind: 'serious', desc: { cs: 'Slonovina, eben a zlato. Elegantní turnajovka.', en: 'Ivory, ebony and gold. Elegant tournament feel.' },
    font: "'Inter', sans-serif", displayFont: "'Cormorant Garamond', serif",
    colors: { bg: '#0F1013', surface: '#17181C', surface2: '#1F2126', bar: '#0B0C0E', border: '#26282E', text: '#ECE6D8', muted: '#9C968A', soft: '#C9C2B3', accent: '#C9A961', accentText: '#0F1013', accentShadow: '#7A6533', link: '#D9BC7A', danger: '#E39A8E' },
    board: 'velmistr', pieces: 'velmistr', chatty: false, labels: STD,
  },
  {
    id: 'geometrie', name: { cs: 'Geometrie', en: 'Geometry' }, kind: 'serious', desc: { cs: 'Minimalismus. Kruh, čtverec, trojúhelník, kříž.', en: 'Minimalism. Circle, square, triangle, cross.' },
    font: "'Space Grotesk', sans-serif", displayFont: "'Space Grotesk', sans-serif",
    colors: { bg: '#F4F3EF', surface: '#FFFFFF', surface2: '#EAE7DE', bar: '#FFFFFF', border: '#DDD9CF', text: '#1A1A1A', muted: '#55534E', soft: '#3A3934', accent: '#1A1A1A', accentText: '#FFFFFF', accentShadow: '#55534E', link: '#1A1A1A', danger: '#C2412D' },
    board: 'geometrie', pieces: 'geometrie', chatty: false, labels: STD,
  },
  {
    id: 'kresleny', name: { cs: 'Kreslený', en: 'Cartoon' }, kind: 'funny', desc: { cs: 'Figurky s očima, co se lekají a pláčou.', en: 'Pieces with eyes that get scared and cry.' },
    font: "'Fredoka', sans-serif", displayFont: "'Fredoka', sans-serif",
    colors: { bg: '#FFF3D6', surface: '#FFFFFF', surface2: '#FFE7A8', bar: '#FFFFFF', border: '#1E1B3A', text: '#1E1B3A', muted: '#5A5577', soft: '#3A3560', accent: '#FF6FA8', accentText: '#1E1B3A', accentShadow: '#1E1B3A', link: '#5A2BD9', danger: '#E0245E' },
    board: 'kresleny', pieces: 'kresleny', chatty: true, labels: STD,
  },
  {
    id: 'retro', name: { cs: 'Retro', en: 'Retro' }, kind: 'funny', desc: { cs: '8-bit automat z 80. let. INSERT COIN.', en: '8-bit arcade from the 80s. INSERT COIN.' },
    font: "'Press Start 2P', monospace", displayFont: "'Press Start 2P', monospace",
    colors: { bg: '#081109', surface: '#0C1A0F', surface2: '#12261A', bar: '#081109', border: '#1F7A3A', text: '#39FF6A', muted: '#8FD9A0', soft: '#B6FFC8', accent: '#FFE14D', accentText: '#081109', accentShadow: '#8A7A1F', link: '#FFE14D', danger: '#FF5C8A' },
    board: 'retro', pieces: 'pixel', chatty: true,
    labels: { cs: L('ZPET', 'TIP', 'FLIP', 'MENU', { title: 'SACHY 3000', footer: 'PRESS START · INSERT COIN' }), en: L('UNDO', 'TIP', 'FLIP', 'MENU', { title: 'CHESS 3000', footer: 'PRESS START · INSERT COIN' }) },
  },
  {
    id: 'neon', name: { cs: 'Neon', en: 'Neon' }, kind: 'funny', desc: { cs: 'Svítící obrysy na noční hraní.', en: 'Glowing outlines for late-night games.' },
    font: "'Nunito Sans', sans-serif", displayFont: "'Nunito Sans', sans-serif",
    colors: { bg: '#0A0614', surface: '#140C26', surface2: '#1D1236', bar: '#07040F', border: '#2E1F52', text: '#F2E9FF', muted: '#B8A8D6', soft: '#D9CCF2', accent: '#FF3DCB', accentText: '#0A0614', accentShadow: '#7A1C62', link: '#3DF5FF', danger: '#FF5C8A' },
    board: 'neon', pieces: 'neon', chatty: true, labels: STD,
  },
  {
    id: 'anime', name: { cs: 'Anime', en: 'Anime' }, kind: 'funny', desc: { cs: 'Sakura, pastelky a figurky s velkýma očima.', en: 'Sakura, pastels and big-eyed pieces.' },
    font: "'Fredoka', sans-serif", displayFont: "'Fredoka', sans-serif",
    colors: { bg: '#FFF0F7', surface: '#FFFFFF', surface2: '#FFDDEE', bar: '#FFFFFF', border: '#F3B6D3', text: '#3A2150', muted: '#7D6390', soft: '#583C70', accent: '#8C6CF0', accentText: '#FFFFFF', accentShadow: '#5B40B8', link: '#C2408A', danger: '#E0245E' },
    board: 'anime', pieces: 'kawaii', chatty: true, labels: STD, unlock: { type: 'achievement', id: 'beat_gojo' },
  },
  {
    id: 'halloween', name: { cs: 'Halloween', en: 'Halloween' }, kind: 'funny', desc: { cs: 'Dýně proti kostem. Bú!', en: 'Pumpkins versus bones. Boo!' },
    font: "'Fredoka', sans-serif", displayFont: "'Fredoka', sans-serif",
    colors: { bg: '#120C18', surface: '#1E1528', surface2: '#2A1E38', bar: '#0B0710', border: '#3A2A4D', text: '#F6EEDF', muted: '#B9A6C9', soft: '#DCCDE6', accent: '#F07F1E', accentText: '#1A0E04', accentShadow: '#8A430A', link: '#FFB15C', danger: '#FF5C5C' },
    board: 'halloween', pieces: 'halloween', chatty: true, labels: { cs: L('Zpět', 'Věštba', 'Otočit', 'Více', { footer: '🎃 Bú! 👻' }), en: L('Undo', 'Omen', 'Flip', 'More', { footer: '🎃 Boo! 👻' }) },
    unlock: { type: 'achievement', id: 'puzzles_50' },
  },
  {
    id: 'vanoce', name: { cs: 'Vánoce', en: 'Christmas' }, kind: 'funny', desc: { cs: 'Sníh, cukroví a stromeček místo šachovnice.', en: 'Snow, cookies and a tree instead of a board.' },
    font: "'Fredoka', sans-serif", displayFont: "'Fredoka', sans-serif",
    colors: { bg: '#0F2A1D', surface: '#173A28', surface2: '#1F4A33', bar: '#0A1F15', border: '#2F6B4A', text: '#FFFFFF', muted: '#BFD9C9', soft: '#E3F0E8', accent: '#D62839', accentText: '#FFFFFF', accentShadow: '#7A0F1B', link: '#F5D76E', danger: '#FF7A7A' },
    board: 'vanoce', pieces: 'vanoce', chatty: true, labels: { cs: L('Zpět', 'Dárek', 'Otočit', 'Více', { footer: '❄ Veselé šachy ❄' }), en: L('Undo', 'Gift', 'Flip', 'More', { footer: '❄ Merry chess ❄' }) },
    unlock: { type: 'achievement', id: 'first_win' },
  },
  {
    id: 'bloky', name: { cs: 'Bloky', en: 'Blocks' }, kind: 'funny', desc: { cs: 'Kostičkový svět z hlíny a trávy.', en: 'A blocky world of dirt and grass.' },
    font: "'Press Start 2P', monospace", displayFont: "'Press Start 2P', monospace",
    colors: { bg: '#2B2B2B', surface: '#3C3C3C', surface2: '#4A4A4A', bar: '#1F1F1F', border: '#5A5A5A', text: '#F0F0F0', muted: '#B5B5B5', soft: '#DADADA', accent: '#5DA130', accentText: '#0F1F05', accentShadow: '#2F5A16', link: '#8FD14F', danger: '#E05B4B' },
    board: 'bloky', pieces: 'bloky', chatty: true, labels: { cs: L('ZPET', 'TIP', 'FLIP', 'MENU'), en: L('UNDO', 'TIP', 'FLIP', 'MENU') },
    unlock: { type: 'campaign', step: 5 },
  },
  {
    id: 'kostky', name: { cs: 'Kostky', en: 'Bricks' }, kind: 'funny', desc: { cs: 'Barevné stavebnicové kostičky.', en: 'Colourful toy bricks.' },
    font: "'Fredoka', sans-serif", displayFont: "'Fredoka', sans-serif",
    colors: { bg: '#FFD500', surface: '#FFFFFF', surface2: '#FFF1A6', bar: '#FFFFFF', border: '#111111', text: '#111111', muted: '#4A4A4A', soft: '#222222', accent: '#E3000B', accentText: '#FFFFFF', accentShadow: '#111111', link: '#0055BF', danger: '#E3000B' },
    board: 'kostky', pieces: 'kostky', chatty: true, labels: STD, unlock: { type: 'achievement', id: 'lessons_all' },
  },
  {
    id: 'vesmir', name: { cs: 'Vesmír', en: 'Space' }, kind: 'funny', desc: { cs: 'Šachy mezi hvězdami.', en: 'Chess among the stars.' },
    font: "'Space Grotesk', sans-serif", displayFont: "'Space Grotesk', sans-serif",
    colors: { bg: '#070818', surface: '#11132E', surface2: '#1B1E44', bar: '#05060F', border: '#2A2F5A', text: '#EEF0FF', muted: '#9DA3D6', soft: '#CDD1F5', accent: '#FFB347', accentText: '#1A0F00', accentShadow: '#8A5A14', link: '#8FD8FF', danger: '#FF6B8B' },
    board: 'vesmir', pieces: 'vesmir', chatty: true, labels: { cs: L('Zpět', 'Radar', 'Otočit', 'Více'), en: L('Undo', 'Radar', 'Flip', 'More') },
    unlock: { type: 'achievement', id: 'rush_15' },
  },
];

/** Postaví styl z vlastních barev uživatele. */
export function customTheme(c: CustomTheme): Theme {
  const light = lum(c.bg) > 0.55;
  return {
    id: 'custom', name: { cs: 'Vlastní', en: 'Custom' }, kind: 'custom', desc: { cs: 'Tvoje barvy.', en: 'Your colours.' },
    font: "'Nunito Sans', sans-serif", displayFont: "'Nunito Sans', sans-serif",
    colors: {
      bg: c.bg, surface: mix(c.bg, light ? '#000000' : '#FFFFFF', 0.07), surface2: mix(c.bg, light ? '#000000' : '#FFFFFF', 0.14),
      bar: mix(c.bg, '#000000', 0.2), border: mix(c.bg, light ? '#000000' : '#FFFFFF', 0.12),
      text: light ? '#161616' : '#F4F4F4', muted: light ? '#5A5A5A' : '#ABABAB', soft: light ? '#333333' : '#D0D0D0',
      accent: c.accent, accentText: lum(c.accent) > 0.5 ? '#111111' : '#FFFFFF', accentShadow: mix(c.accent, '#000000', 0.4),
      link: light ? mix(c.accent, '#000000', 0.2) : mix(c.accent, '#FFFFFF', 0.3), danger: '#E0524A',
    },
    board: 'custom', pieces: 'klasik', chatty: false, labels: STD,
  };
}

export function customBoard(c: CustomTheme): BoardColors {
  return { id: 'custom', name: 'Vlastní', light: c.light, dark: c.dark, hl: [mix(c.light, '#F5D000', 0.45), mix(c.dark, '#F5D000', 0.45)] };
}

function hex(c: string) {
  const n = parseInt(c.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function lum(c: string) {
  const [r, g, b] = hex(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
function mix(a: string, b: string, t: number) {
  const x = hex(a);
  const y = hex(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

/** Nastaví CSS proměnné a data-theme na <html>. */
export function applyTheme(t: Theme) {
  const root = document.documentElement;
  root.dataset.theme = t.id;
  root.style.setProperty('--font', t.font);
  root.style.setProperty('--font-display', t.displayFont);
  for (const [k, v] of Object.entries(t.colors)) {
    root.style.setProperty('--' + k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()), v);
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.colors.bg);
  if (Capacitor.isNativePlatform()) {
    // světlé pozadí => tmavé ikony ve stavovém řádku
    SystemBars.setStyle({ style: lum(t.colors.bg) > 0.6 ? SystemBarsStyle.Light : SystemBarsStyle.Dark }).catch(() => undefined);
  }
}
