// Soupeři: klasičtí boti (úrovně 1–12), trenéři (komentují tvoje tahy) a hráči-osobnosti (vlastní styl a hlášky).
// Silnější soupeři (>= 1350) používají UCI_Elo ze Stockfishe, slabší mají nízkou hloubku + náhodné "chyby".

export type BotKind = 'bot' | 'coach' | 'star';
export type QuipEvent = 'start' | 'capture' | 'lost_piece' | 'check' | 'win' | 'lose' | 'idle';
/** Hodnocení tvého tahu trenérem */
export type Grade = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

export interface Bot {
  id: string;
  kind: BotKind;
  level: number;
  name: string;
  elo: number;
  /** emoji nebo znak */
  avatar: string;
  /** fotka v public/avatars/ (má přednost před emoji) */
  photo?: string;
  desc: string;
  /** pravděpodobnost úplně náhodného tahu (0–1) */
  blunder: number;
  depth?: number;
  uciElo?: number;
  movetime: number;
  quips?: Partial<Record<QuipEvent, string[]>>;
  /** hlášky trenéra k tvému tahu; {best} = lepší tah */
  coach?: Partial<Record<Grade, string[]>>;
}

export const BOTS: Bot[] = [
  {
    id: 'bramborak', kind: 'bot', level: 1, name: 'Bramborák', elo: 250, avatar: '🥔', desc: 'IQ: brambora. Ale srdce má velké.',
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
  { id: 'pepik', kind: 'bot', level: 2, name: 'Pepík', elo: 400, avatar: '🧢', desc: 'Šachy hraje od včerejška.', blunder: 0.5, depth: 1, movetime: 200 },
  { id: 'mana', kind: 'bot', level: 3, name: 'Máňa', elo: 600, avatar: '🧶', desc: 'Hraje s babičkou každou neděli.', blunder: 0.35, depth: 2, movetime: 250 },
  { id: 'vasek', kind: 'bot', level: 4, name: 'Vašek', elo: 850, avatar: '⚽', desc: 'Útočí, i když nemá čím.', blunder: 0.22, depth: 3, movetime: 300 },
  { id: 'aja', kind: 'bot', level: 5, name: 'Ája', elo: 1100, avatar: '🎧', desc: 'Zná pár zahájení nazpaměť.', blunder: 0.12, depth: 5, movetime: 300 },
  { id: 'honza', kind: 'bot', level: 6, name: 'Honza', elo: 1450, avatar: '♜', desc: 'Klubový hráč. Nic nedaruje zadarmo.', blunder: 0.03, uciElo: 1450, movetime: 400 },
  { id: 'radek', kind: 'bot', level: 7, name: 'Radek', elo: 1700, avatar: '🧠', desc: 'Počítá tři tahy dopředu.', blunder: 0, uciElo: 1700, movetime: 500 },
  { id: 'lenka', kind: 'bot', level: 8, name: 'Lenka', elo: 1950, avatar: '🦊', desc: 'Taktická liška.', blunder: 0, uciElo: 1950, movetime: 600 },
  { id: 'profesor', kind: 'bot', level: 9, name: 'Profesor', elo: 2200, avatar: '🎓', desc: 'Učí šachy na gymplu.', blunder: 0, uciElo: 2200, movetime: 700 },
  { id: 'mistr', kind: 'bot', level: 10, name: 'Mistr Petr', elo: 2400, avatar: '🏅', desc: 'Mezinárodní mistr.', blunder: 0, uciElo: 2400, movetime: 800 },
  { id: 'velmistr', kind: 'bot', level: 11, name: 'Velmistr Novák', elo: 2650, avatar: '👑', desc: 'Velmistr. Hodně štěstí.', blunder: 0, uciElo: 2650, movetime: 1000 },
  { id: 'mat', kind: 'bot', level: 12, name: 'Mat.', elo: 3000, avatar: '♞', desc: 'Engine naplno. Nedá se porazit. Asi.', blunder: 0, movetime: 1200 },

  // ===== Trenéři – hrají a komentují každý tvůj tah =====
  {
    id: 'gojo', kind: 'coach', level: 7, name: 'Satoru Gojo', elo: 1600, avatar: '∞', photo: 'avatars/gojo.jpg',
    desc: 'Nejsilnější trenér. Ví o tom. Komentuje každý tvůj tah.',
    blunder: 0.02, uciElo: 1600, movetime: 500,
    quips: {
      start: ['Yo! Klid, jsem nejsilnější. Ale na tebe budu hodný. Možná.', 'Ukaž, co umíš. Já se mezitím nudím.'],
      capture: ['Domain Expansion: tvoje figurka je teď moje.', 'Díky, beru si to.'],
      lost_piece: ['Tu jsem tam nechal schválně. Jasně že schválně.', 'Hm. Ani Infinity to nezastavilo.'],
      check: ['Šach. Neschováš se.', 'Šach. Tohle jsem viděl i se zavázanýma očima.'],
      win: ['Jsem prostě nejsilnější. Ale fakt ses zlepšil!', 'Vyhrál jsem. Překvapení? Ne.'],
      lose: ['Cože?! Porazil jsi nejsilnějšího? …Respekt.', 'OK, tohle si zapíšu. Dobrá hra.'],
      idle: ['Sundám pásku z očí, ať tohle vidím líp.', 'Přemýšlej. Já počkám. Mám nekonečno času.'],
    },
    coach: {
      best: ['Tohle je ono! Skoro jako já.', 'Nejlepší tah. Začínám se bát. Trochu.', 'Perfektní. Takhle se to dělá.'],
      good: ['Dobrý tah. Pokračuj.', 'Solidní. Nic proti.'],
      inaccuracy: ['Ujde to, ale lepší bylo {best}.', 'Hmm, nepřesnost. Zkus příště {best}.'],
      mistake: ['Au. Tohle ti Infinity nezachrání. Lepší byl {best}.', 'Chyba. Podívej se na {best}.'],
      blunder: ['Tys mi to právě daroval… Lepší bylo {best}.', 'Hrubka! Tohle jsem viděl i přes pásku. Správně {best}.'],
    },
  },
  {
    id: 'jana', kind: 'coach', level: 3, name: 'Trenérka Jana', elo: 700, avatar: '🧑‍🏫',
    desc: 'Trpělivá trenérka pro začátečníky. Hraje slaběji a všechno vysvětlí.',
    blunder: 0.25, depth: 2, movetime: 300,
    quips: {
      start: ['Ahoj! Zahraj si v klidu, budu ti radit.'],
      capture: ['Teď jsem ti sebrala figurku – hlídej si, co je napadené.'],
      lost_piece: ['Výborně, vzal jsi mi figurku!'],
      check: ['Šach! Musíš krále zachránit.'],
      win: ['Tentokrát jsem vyhrála já, ale šlo ti to. Zkusíme znova?'],
      lose: ['Gratuluju, vyhrál jsi! Jsem na tebe pyšná.'],
      idle: ['Než táhneš, podívej se, co soupeř napadá.'],
    },
    coach: {
      best: ['Skvělý tah, přesně tohle bych zahrála.', 'Výborně!'],
      good: ['Dobrý tah.', 'To je v pořádku.'],
      inaccuracy: ['Není to chyba, ale {best} by byl o kousek lepší.'],
      mistake: ['Pozor, tohle je chyba. Lepší byl tah {best}.'],
      blunder: ['Ouha, tohle ztrácí hodně. Správně bylo {best}. Zkus vrátit tah.'],
    },
  },
  {
    id: 'hugo', kind: 'coach', level: 9, name: 'Trenér Hugo', elo: 2100, avatar: '📋',
    desc: 'Přísný klubový trenér. Hraje naplno a nic nepromine.',
    blunder: 0, uciElo: 2100, movetime: 700,
    quips: {
      start: ['Soustředění. Začínáme.'],
      win: ['Rozbor partie je povinný. Klikni na Analyzovat.'],
      lose: ['Dobře. Tohle byla poctivá výhra.'],
      check: ['Šach.'],
      idle: ['Kandidátní tahy. Pak počítej.'],
    },
    coach: {
      best: ['Přesně.', 'Správně.'],
      good: ['Přijatelné.'],
      inaccuracy: ['Nepřesné. {best}.'],
      mistake: ['Chyba. {best} a máš výhodu.'],
      blunder: ['Hrubá chyba. {best}. Takhle se partie nevyhrávají.'],
    },
  },

  // ===== Hráči-osobnosti =====
  {
    id: 'gambit', kind: 'star', level: 6, name: 'Kapitán Gambit', elo: 1500, avatar: '🎥',
    desc: 'Šachový youtuber. Obětuje pěšce pro „obsah“ a všechno hlasitě komentuje.',
    blunder: 0.05, uciElo: 1500, movetime: 400,
    quips: {
      start: ['ČAU LIDI! Dneska hrajeme proti tobě a bude to ŠÍLENÝ!', 'Nezapomeň dát like. Teda… táhni.'],
      capture: ['A on tam tu figurku prostě NECHAL! Neuvěřitelný!', 'Beru! Tohle dám do thumbnailu.'],
      lost_piece: ['NE NE NE NE. To byla oběť. Pro obsah.', 'Chat, viděli jste to? Já ne.'],
      check: ['ŠACH! Chat se právě zbláznil!'],
      win: ['GG! Tohle bude video týdne.'],
      lose: ['Tohle stříhnem. Nikdo to neuvidí.'],
      idle: ['Co tady hraje velmistr? …Já taky nevím.'],
    },
  },
  {
    id: 'max', kind: 'star', level: 11, name: 'Šampion Max', elo: 2750, avatar: '🏆',
    desc: 'Mistr světa v klidu. Vymačká výhru i z remízové koncovky.',
    blunder: 0, uciElo: 2750, movetime: 1000,
    quips: {
      start: ['Ahoj. Hodně štěstí.'],
      capture: ['Hm.'],
      lost_piece: ['Zajímavé.'],
      check: ['Šach.'],
      win: ['Dobrá partie. Koncovka byla rozhodující.'],
      lose: ['Gratuluju. To se mi nestává často.'],
      idle: ['Remíza? Ne. Hrajeme dál.', 'Tohle je jen lepší koncovka. Pro mě.'],
    },
  },
  {
    id: 'kouzelnik', kind: 'star', level: 9, name: 'Kouzelník Kryštof', elo: 2150, avatar: '🪄',
    desc: 'Obětuje figury jak na běžícím pásu. Hlavně ať je to hezké.',
    blunder: 0.04, uciElo: 2150, movetime: 600,
    quips: {
      start: ['Šachovnice je jeviště. Představení začíná!'],
      capture: ['Abrakadabra – a figurka je pryč.'],
      lost_piece: ['Oběť! Uvidíš za tři tahy.', 'Tohle nebyla chyba, to byl trik.'],
      check: ['Šach! A teď pozor na kouzlo.'],
      win: ['Ta-dá! 🎩'],
      lose: ['Kouzlo se nepovedlo. Potlesk pro tebe.'],
      idle: ['Co kdybych obětoval dámu? Jen tak.'],
    },
  },
  {
    id: 'sara', kind: 'star', level: 7, name: 'Speedrun Sára', elo: 1750, avatar: '⚡',
    desc: 'Bleskovkářka. Táhne dřív, než dotáhneš ty.',
    blunder: 0.03, uciElo: 1750, movetime: 150,
    quips: {
      start: ['Rychle, rychle, nemám celý den!'],
      capture: ['Hotovo. Další.'],
      lost_piece: ['Misclick. Fakt.'],
      check: ['Šach. Pospěš si.'],
      win: ['Any% speedrun – nový rekord!'],
      lose: ['GG, odveta, hned teď!'],
      idle: ['Tik tak, tik tak…'],
    },
  },
  {
    id: 'bozena', kind: 'star', level: 4, name: 'Babička Božena', elo: 900, avatar: '👵',
    desc: 'Hraje pomalu, u čaje. Ale střelce umí.',
    blunder: 0.18, depth: 3, movetime: 400,
    quips: {
      start: ['Pojď, broučku, zahrajem si. Dáš si buchtu?'],
      capture: ['Tohle si babička vezme, jo?'],
      lost_piece: ['Jejda, to jsem neviděla. Brýle, kde mám brýle?'],
      check: ['Šach, broučku!'],
      win: ['No vidíš, babička to ještě umí.'],
      lose: ['Ty jsi ale šikovnej! Tady máš buchtu.'],
      idle: ['Počkej, dolívám čaj…'],
    },
  },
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

const GENERIC_COACH: Record<Grade, string[]> = {
  best: ['Nejlepší tah!'],
  good: ['Dobrý tah.'],
  inaccuracy: ['Nepřesnost. Lepší byl {best}.'],
  mistake: ['Chyba. Lepší byl {best}.'],
  blunder: ['Hrubá chyba! Lepší byl {best}.'],
};

const pick = (l: string[]) => l[Math.floor(Math.random() * l.length)];

export function quip(bot: Bot, ev: QuipEvent): string {
  return pick(bot.quips?.[ev] ?? GENERIC_QUIPS[ev]);
}

export function coachLine(bot: Bot, grade: Grade, best: string): string {
  return pick(bot.coach?.[grade] ?? GENERIC_COACH[grade]).replace('{best}', best);
}

/** Soupeř mluví vždy (trenéři, osobnosti, Bramborák); ostatní boti jen ve funny stylech. */
export const alwaysTalks = (b: Bot) => b.kind !== 'bot' || !!b.quips;

/** Ztráta v centipěšcích => známka tahu */
export function gradeMove(loss: number, wasBest: boolean): Grade {
  if (wasBest || loss <= 15) return 'best';
  if (loss < 50) return 'good';
  if (loss < 120) return 'inaccuracy';
  if (loss < 300) return 'mistake';
  return 'blunder';
}

export const GRADE_LABEL: Record<Grade, { label: string; icon: string; color: string }> = {
  best: { label: 'Nejlepší', icon: '★', color: '#5FBF7A' },
  good: { label: 'Dobrý', icon: '✓', color: '#9BD67E' },
  inaccuracy: { label: 'Nepřesnost', icon: '?!', color: '#E0C23B' },
  mistake: { label: 'Chyba', icon: '?', color: '#E0893B' },
  blunder: { label: 'Hrubá chyba', icon: '??', color: '#E0524A' },
};
