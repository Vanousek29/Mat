import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';

// Styly aplikace. Každý styl mění barvy appky, šachovnici, figurky, fonty a humor.
export interface BoardColors {
  id: string;
  name: string;
  light: string;
  dark: string;
  /** zvýraznění posledního tahu [světlé pole, tmavé pole] */
  hl: [string, string];
}

export interface Theme {
  id: string;
  name: string;
  kind: 'serious' | 'funny';
  desc: string;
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
  labels: { undo: string; hint: string; flip: string; resign: string; title?: string; footer?: string };
  /** Funny styly: bot kecá v bublině; seriózní: komentář hodnocení pozice */
  chatty: boolean;
}

export const BOARDS: BoardColors[] = [
  { id: 'klasik', name: 'Klasik', light: '#E9E4D4', dark: '#7A9A5C', hl: ['#F2E27A', '#C3B744'] },
  { id: 'velmistr', name: 'Velmistr', light: '#E6DCC3', dark: '#8C7A55', hl: ['#E8C97A', '#B8954A'] },
  { id: 'drevo', name: 'Dřevo', light: '#E8C99B', dark: '#A0693B', hl: ['#F0D77A', '#C79A3A'] },
  { id: 'geometrie', name: 'Geometrie', light: '#F4F1E8', dark: '#D9D4C7', hl: ['#F3E08A', '#DCC765'] },
  { id: 'kresleny', name: 'Kreslený', light: '#FFE88A', dark: '#FF9BC4', hl: ['#9EE6FF', '#9EE6FF'] },
  { id: 'retro', name: 'Retro', light: '#1F7A3A', dark: '#0E3A1A', hl: ['#6B6A1A', '#6B6A1A'] },
  { id: 'neon', name: 'Neon', light: '#1D1236', dark: '#120A22', hl: ['#4A1F6B', '#3A1656'] },
];

export const THEMES: Theme[] = [
  {
    id: 'klasik', name: 'Klasik', kind: 'serious', desc: 'Tmavá appka, zelená šachovnice. Jako doma.',
    font: "'Nunito Sans', sans-serif", displayFont: "'Nunito Sans', sans-serif",
    colors: { bg: '#23262A', surface: '#2E3237', surface2: '#3A3F45', bar: '#1B1E21', border: '#33373C', text: '#F2F2F0', muted: '#A9AFB6', soft: '#C9CED4', accent: '#6DBF4B', accentText: '#12240B', accentShadow: '#3E7A27', link: '#9BD67E', danger: '#E07A6A' },
    board: 'klasik', pieces: 'klasik', chatty: false,
    labels: { undo: 'Zpět tah', hint: 'Nápověda', flip: 'Otočit', resign: 'Vzdát' },
  },
  {
    id: 'velmistr', name: 'Velmistr', kind: 'serious', desc: 'Slonovina, eben a zlato. Elegantní turnajovka.',
    font: "'Inter', sans-serif", displayFont: "'Cormorant Garamond', serif",
    colors: { bg: '#0F1013', surface: '#17181C', surface2: '#1F2126', bar: '#0B0C0E', border: '#26282E', text: '#ECE6D8', muted: '#9C968A', soft: '#C9C2B3', accent: '#C9A961', accentText: '#0F1013', accentShadow: '#7A6533', link: '#D9BC7A', danger: '#E39A8E' },
    board: 'velmistr', pieces: 'velmistr', chatty: false,
    labels: { undo: 'Zpět', hint: 'Nápověda', flip: 'Otočit', resign: 'Vzdát' },
  },
  {
    id: 'geometrie', name: 'Geometrie', kind: 'serious', desc: 'Minimalismus. Kruh, čtverec, trojúhelník, kříž.',
    font: "'Space Grotesk', sans-serif", displayFont: "'Space Grotesk', sans-serif",
    colors: { bg: '#F4F3EF', surface: '#FFFFFF', surface2: '#EAE7DE', bar: '#FFFFFF', border: '#DDD9CF', text: '#1A1A1A', muted: '#55534E', soft: '#3A3934', accent: '#1A1A1A', accentText: '#FFFFFF', accentShadow: '#55534E', link: '#1A1A1A', danger: '#C2412D' },
    board: 'geometrie', pieces: 'geometrie', chatty: false,
    labels: { undo: 'Zpět', hint: 'Nápověda', flip: 'Otočit', resign: 'Vzdát' },
  },
  {
    id: 'kresleny', name: 'Kreslený', kind: 'funny', desc: 'Figurky s očima, co se lekají. A Bramborák.',
    font: "'Fredoka', sans-serif", displayFont: "'Fredoka', sans-serif",
    colors: { bg: '#FFF3D6', surface: '#FFFFFF', surface2: '#FFE7A8', bar: '#FFFFFF', border: '#1E1B3A', text: '#1E1B3A', muted: '#5A5577', soft: '#3A3560', accent: '#FF6FA8', accentText: '#1E1B3A', accentShadow: '#1E1B3A', link: '#5A2BD9', danger: '#E0245E' },
    board: 'kresleny', pieces: 'kresleny', chatty: true,
    labels: { undo: 'Zpět tah', hint: 'Nápověda', flip: 'Otočit', resign: 'Vzdát se' },
  },
  {
    id: 'retro', name: 'Retro', kind: 'funny', desc: '8-bit automat z 80. let. INSERT COIN.',
    font: "'Press Start 2P', monospace", displayFont: "'Press Start 2P', monospace",
    colors: { bg: '#081109', surface: '#0C1A0F', surface2: '#12261A', bar: '#081109', border: '#1F7A3A', text: '#39FF6A', muted: '#8FD9A0', soft: '#B6FFC8', accent: '#FFE14D', accentText: '#081109', accentShadow: '#8A7A1F', link: '#FFE14D', danger: '#FF5C8A' },
    board: 'retro', pieces: 'pixel', chatty: true,
    labels: { undo: 'ZPĚT', hint: 'TIP', flip: 'OTOČ', resign: 'GAME OVER', title: 'ŠACHY 3000', footer: 'PRESS START · INSERT COIN' },
  },
  {
    id: 'neon', name: 'Neon', kind: 'funny', desc: 'Svítící obrysy na noční hraní.',
    font: "'Nunito Sans', sans-serif", displayFont: "'Nunito Sans', sans-serif",
    colors: { bg: '#0A0614', surface: '#140C26', surface2: '#1D1236', bar: '#07040F', border: '#2E1F52', text: '#F2E9FF', muted: '#B8A8D6', soft: '#D9CCF2', accent: '#FF3DCB', accentText: '#0A0614', accentShadow: '#7A1C62', link: '#3DF5FF', danger: '#FF5C8A' },
    board: 'neon', pieces: 'neon', chatty: true,
    labels: { undo: 'Zpět', hint: 'Nápověda', flip: 'Otočit', resign: 'Vzdát' },
  },
];

export const themeById = (id: string) => THEMES.find((t) => t.id === id) ?? THEMES[0];
export const boardById = (id: string) => BOARDS.find((b) => b.id === id) ?? BOARDS[0];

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
    const light = parseInt(t.colors.bg.slice(1, 3), 16) > 160;
    SystemBars.setStyle({ style: light ? SystemBarsStyle.Light : SystemBarsStyle.Dark }).catch(() => undefined);
  }
}
