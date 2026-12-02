// Sady figurek – tvary převzaté z návrhu (design/Pieces.dc.html), viewBox 0 0 100 100.
export type PieceType = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';
export type PieceColor = 'w' | 'b';

const base = 'M24 80H76Q78 85 76 90H24Q22 85 24 80Z';

const classic: Record<PieceType, string> = {
  p: 'M38 30a12 12 0 1 0 24 0a12 12 0 1 0-24 0ZM38 46Q50 40 62 46L58 52Q66 70 70 80H30Q34 70 42 52Z' + base,
  r: 'M28 20H38V28H45V20H55V28H62V20H72V36L64 42V70L70 80H30L36 70V42L28 36Z' + base,
  b: 'M45 14a5 5 0 1 0 10 0a5 5 0 1 0-10 0ZM50 20Q66 34 62 50Q58 58 50 58Q42 58 38 50Q34 34 50 20ZM36 60H64V65H36ZM40 65Q46 72 34 80H66Q54 72 60 65Z' + base,
  n: 'M30 80Q32 62 44 52Q36 52 30 56Q24 50 30 42Q40 26 52 22L54 12L60 22Q74 30 72 52Q70 66 70 80Z' + base,
  q: 'M24 30L36 50L40 24L50 46L60 24L64 50L76 30L68 62H32ZM34 64H66Q60 72 66 80H34Q40 72 34 64Z' + base,
  k: 'M47 6H53V12H59V18H53V24H47V18H41V12H47ZM50 26Q70 28 66 48L62 62H38L34 48Q30 28 50 26ZM34 64H66Q60 72 66 80H34Q40 72 34 64Z' + base,
};

const geo: Record<PieceType, string> = {
  p: 'M34 62a16 16 0 1 0 32 0a16 16 0 1 0-32 0Z',
  r: 'M28 30H72V86H28Z',
  b: 'M50 16L80 86H20Z',
  n: 'M28 18H54V58H76V86H28Z',
  q: 'M50 12L84 50L50 88L16 50Z',
  k: 'M40 12H60V36H84V56H60V88H40V56H16V36H40Z',
};

const bitmaps: Record<PieceType, string[]> = {
  p: ['..........', '....##....', '...####...', '...####...', '....##....', '....##....', '...####...', '...####...', '..######..', '..######..'],
  r: ['..........', '..#.##.#..', '..######..', '...####...', '...####...', '...####...', '...####...', '..######..', '.########.', '.########.'],
  b: ['....##....', '...#.##...', '...##.#...', '...####...', '....##....', '...####...', '....##....', '...####...', '..######..', '.########.'],
  n: ['..........', '...###....', '..#####...', '.##.####..', '.#######..', '....####..', '...####...', '..#####...', '..######..', '.########.'],
  q: ['.#..##..#.', '.##.##.##.', '..######..', '..######..', '...####...', '....##....', '...####...', '...####...', '..######..', '.########.'],
  k: ['....##....', '...####...', '....##....', '..######..', '.########.', '..######..', '...####...', '...####...', '..######..', '.########.'],
};

const pixel = Object.fromEntries(
  (Object.keys(bitmaps) as PieceType[]).map((k) => {
    let d = '';
    bitmaps[k].forEach((row, r) =>
      row.split('').forEach((ch, c) => {
        if (ch === '#') d += `M${c * 10} ${r * 10}h10v10h-10Z`;
      }),
    );
    return [k, d];
  }),
) as Record<PieceType, string>;

/** Pozice očí pro Kreslený styl: [x levé, x pravé, y] */
export const EYES: Record<PieceType, [number, number, number]> = {
  p: [45, 55, 30], r: [44, 56, 52], b: [44, 56, 42], n: [54, 64, 34], q: [44, 56, 54], k: [44, 56, 44],
};

interface Look { fill: string; stroke?: string; sw?: number; glow?: boolean }

export interface PieceSet {
  id: string;
  name: string;
  shapes: Record<PieceType, string>;
  w: Look;
  b: Look;
  eyes?: boolean;
  pixel?: boolean;
}

export const PIECE_SETS: PieceSet[] = [
  { id: 'klasik', name: 'Klasik', shapes: classic, w: { fill: '#FFFFFF', stroke: '#2A2A2A', sw: 3 }, b: { fill: '#262421', stroke: '#111111', sw: 2 } },
  { id: 'velmistr', name: 'Velmistr', shapes: classic, w: { fill: '#FAF6EC', stroke: '#8C6F2E', sw: 2.5 }, b: { fill: '#14161A', stroke: '#C9A961', sw: 2.5 } },
  { id: 'geometrie', name: 'Geometrie', shapes: geo, w: { fill: '#FFFFFF', stroke: '#1A1A1A', sw: 6 }, b: { fill: '#1A1A1A', stroke: '#1A1A1A', sw: 6 } },
  { id: 'kresleny', name: 'Kreslený', shapes: classic, w: { fill: '#FFFFFF', stroke: '#1E1B3A', sw: 5 }, b: { fill: '#8E6BFF', stroke: '#1E1B3A', sw: 5 }, eyes: true },
  { id: 'pixel', name: 'PIXEL', shapes: pixel, w: { fill: '#E8FFE0' }, b: { fill: '#FF5C8A' }, pixel: true },
  { id: 'neon', name: 'Neon', shapes: classic, w: { fill: 'none', stroke: '#3DF5FF', sw: 3.5, glow: true }, b: { fill: 'none', stroke: '#FF3DCB', sw: 3.5, glow: true } },
  { id: 'kawaii', name: 'Kawaii', shapes: classic, w: { fill: '#FFF6FB', stroke: '#C2408A', sw: 4 }, b: { fill: '#6E5BD6', stroke: '#2B1E5C', sw: 4 }, eyes: true },
  { id: 'halloween', name: 'Halloween', shapes: classic, w: { fill: '#F3E9D2', stroke: '#2A1A0E', sw: 3.5 }, b: { fill: '#F07F1E', stroke: '#2A1A0E', sw: 3.5 } },
  { id: 'vanoce', name: 'Vánoce', shapes: classic, w: { fill: '#FFFFFF', stroke: '#B3132B', sw: 3.5 }, b: { fill: '#1F6B3A', stroke: '#0E3A1E', sw: 3 } },
  { id: 'bloky', name: 'Bloky', shapes: pixel, w: { fill: '#F5F0E1' }, b: { fill: '#1E1E1E' }, pixel: true },
  { id: 'kostky', name: 'Kostky', shapes: classic, w: { fill: '#FFD500', stroke: '#111111', sw: 5 }, b: { fill: '#E3000B', stroke: '#111111', sw: 5 } },
  { id: 'vesmir', name: 'Vesmír', shapes: classic, w: { fill: 'none', stroke: '#FFFFFF', sw: 3.5, glow: true }, b: { fill: 'none', stroke: '#FFB347', sw: 3.5, glow: true } },
];

export const pieceSetById = (id: string) => PIECE_SETS.find((s) => s.id === id) ?? PIECE_SETS[0];
