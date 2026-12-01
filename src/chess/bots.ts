// 12 offline botů od začátečníka po velmistra.
// Silnější boti (>= 1350) používají UCI_Elo ze Stockfishe, slabší mají nízkou hloubku + náhodné "chyby".
export interface Bot {
  id: string;
  level: number;
  name: string;
  elo: number;
  avatar: string;
  desc: string;
  /** pravděpodobnost úplně náhodného tahu (0–1) */
  blunder: number;
  depth?: number;
  uciElo?: number;
  movetime: number;
  quips?: Partial<Record<QuipEvent, string[]>>;
}

export type QuipEvent = 'start' | 'capture' | 'lost_piece' | 'check' | 'win' | 'lose' | 'idle';

export const BOTS: Bot[] = [
  {
    id: 'bramborak', level: 1, name: 'Bramborák', elo: 250, avatar: '🥔', desc: 'IQ: brambora. Ale srdce má velké.',
    blunder: 0.7, depth: 1, movetime: 200,
    quips: {
      start: ['Ahoj! Já jsem Bramborák. Šachy znám… asi.', 'Kdo z nás je bílej? Jo, ty. Dobře.'],
      capture: ['Mňam, figurka!', 'Tohle jsem fakt chtěl. Myslím.'],
      lost_piece: ['Počkej… kam zmizel můj kůň?!', 'To byl plán. Fakt.', 'Au. To bolelo do slupky.'],
      check: ['ŠACH! Teda… doufám, že se to tak říká.'],
      win: ['Vyhrál jsem?! Jdu to říct mámě bramboře!'],
      lose: ['Gratuluju. Jdu se uvařit.', 'Příště budu hranolka. Hranolky jsou rychlejší.'],
      idle: ['Hmm…', 'Přemýšlím. Bolí to.', 'Kam se táhne střelcem? Šikmo? Fakt?'],
    },
  },
  { id: 'pepik', level: 2, name: 'Pepík', elo: 400, avatar: '🧢', desc: 'Šachy hraje od včerejška.', blunder: 0.5, depth: 1, movetime: 200 },
  { id: 'mana', level: 3, name: 'Máňa', elo: 600, avatar: '🧶', desc: 'Hraje s babičkou každou neděli.', blunder: 0.35, depth: 2, movetime: 250 },
  { id: 'vasek', level: 4, name: 'Vašek', elo: 850, avatar: '⚽', desc: 'Útočí, i když nemá čím.', blunder: 0.22, depth: 3, movetime: 300 },
  { id: 'aja', level: 5, name: 'Ája', elo: 1100, avatar: '🎧', desc: 'Zná pár zahájení nazpaměť.', blunder: 0.12, depth: 5, movetime: 300 },
  { id: 'honza', level: 6, name: 'Honza', elo: 1450, avatar: '♜', desc: 'Klubový hráč. Nic nedaruje zadarmo.', blunder: 0.03, uciElo: 1450, movetime: 400 },
  { id: 'radek', level: 7, name: 'Radek', elo: 1700, avatar: '🧠', desc: 'Počítá tři tahy dopředu.', blunder: 0, uciElo: 1700, movetime: 500 },
  { id: 'lenka', level: 8, name: 'Lenka', elo: 1950, avatar: '🦊', desc: 'Taktická liška.', blunder: 0, uciElo: 1950, movetime: 600 },
  { id: 'profesor', level: 9, name: 'Profesor', elo: 2200, avatar: '🎓', desc: 'Učí šachy na gymplu.', blunder: 0, uciElo: 2200, movetime: 700 },
  { id: 'mistr', level: 10, name: 'Mistr Petr', elo: 2400, avatar: '🏅', desc: 'Mezinárodní mistr.', blunder: 0, uciElo: 2400, movetime: 800 },
  { id: 'velmistr', level: 11, name: 'Velmistr Novák', elo: 2650, avatar: '👑', desc: 'Velmistr. Hodně štěstí.', blunder: 0, uciElo: 2650, movetime: 1000 },
  { id: 'mat', level: 12, name: 'Mat.', elo: 3000, avatar: '♞', desc: 'Engine naplno. Nedá se porazit. Asi.', blunder: 0, movetime: 1200 },
];

export const botById = (id: string) => BOTS.find((b) => b.id === id) ?? BOTS[0];

/** Obecné hlášky pro funny styly, když bot nemá vlastní. */
export const GENERIC_QUIPS: Record<QuipEvent, string[]> = {
  start: ['Tak jdeme na to!', 'Hodně štěstí. Budeš ho potřebovat.'],
  capture: ['Děkuju za dárek!', 'Tohle si beru.', 'TVŮJ PĚŠEC JE MŮJ!'],
  lost_piece: ['Hmm, to jsem neviděl.', 'Ups.', 'To byl plán. Asi.'],
  check: ['Šach!', 'Pozor na krále!'],
  win: ['GG! Zkus to znova.'],
  lose: ['GG. Zasloužená výhra.'],
  idle: ['Hmm…', 'Zajímavé…'],
};

export function quip(bot: Bot, ev: QuipEvent): string {
  const list = bot.quips?.[ev] ?? GENERIC_QUIPS[ev];
  return list[Math.floor(Math.random() * list.length)];
}
