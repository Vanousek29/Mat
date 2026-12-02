// Soupeři: klasičtí boti (úrovně 1–12), trenéři (komentují tvoje tahy), hráči-osobnosti a vlastní soupeři.
// Silnější soupeři (>= 1350) používají UCI_Elo ze Stockfishe, slabší mají nízkou hloubku + náhodné "chyby".
import { lang } from '../i18n';
import { customBotsStore, type CustomBotData } from '../store/storage';

export type BotKind = 'bot' | 'coach' | 'star';
export type QuipEvent = 'start' | 'capture' | 'lost_piece' | 'check' | 'win' | 'lose' | 'idle' | 'draw_yes' | 'draw_no';
/** Hodnocení tvého tahu trenérem */
export type Grade = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

interface BotText {
  desc: string;
  quips?: Partial<Record<QuipEvent, string[]>>;
  /** hlášky trenéra k tvému tahu; {best} = lepší tah */
  coach?: Partial<Record<Grade, string[]>>;
}

export interface Bot {
  id: string;
  kind: BotKind;
  level: number;
  name: string;
  elo: number;
  /** emoji nebo znak */
  avatar: string;
  /** fotka v public/avatars/ nebo data URL (má přednost před emoji) */
  photo?: string;
  /** pravděpodobnost úplně náhodného tahu (0–1) */
  blunder: number;
  depth?: number;
  uciElo?: number;
  movetime: number;
  t: { cs: BotText; en: BotText };
  custom?: boolean;
}

const plain = (cs: string, en: string): Bot['t'] => ({ cs: { desc: cs }, en: { desc: en } });

export const BUILTIN_BOTS: Bot[] = [
  {
    id: 'bramborak', kind: 'bot', level: 1, name: 'Bramborák', elo: 250, avatar: '🥔', blunder: 0.7, depth: 1, movetime: 200,
    t: {
      cs: {
        desc: 'IQ: brambora. Ale srdce má velké.',
        quips: {
          start: ['Ahoj! Já jsem Bramborák. Šachy znám… asi.', 'Kdo z nás je bílej? Jo, ty. Dobře.'],
          capture: ['Mňam, figurka!', 'Tohle jsem fakt chtěl. Myslím.'],
          lost_piece: ['Počkej… kam zmizel můj kůň?!', 'To byl plán. Fakt.', 'Au. To bolelo do slupky.'],
          check: ['ŠACH! Teda… doufám, že se to tak říká.'],
          win: ['Vyhrál jsem?! Jdu to říct mámě bramboře!'],
          lose: ['Gratuluju. Jdu se uvařit.', 'Příště budu hranolka. Hranolky jsou rychlejší.'],
          idle: ['Hmm…', 'Přemýšlím. Bolí to.', 'Kam se táhne střelcem? Šikmo? Fakt?'],
          draw_yes: ['Remíza? Jo! Aspoň neprohraju.'],
          draw_no: ['Ne! Já mám plán. Asi.'],
        },
      },
      en: {
        desc: 'IQ: potato. Big heart though.',
        quips: {
          start: ["Hi! I'm Potato Pete. I know chess… probably.", 'Which of us is white? Oh, you. Okay.'],
          capture: ['Yum, a piece!', 'I totally meant that. I think.'],
          lost_piece: ['Wait… where did my horse go?!', 'That was the plan. Really.', 'Ouch. Right in the peel.'],
          check: ["CHECK! Er… that's how you say it, right?"],
          win: ['I won?! Gotta tell mum potato!'],
          lose: ["Congrats. I'm off to get boiled.", "Next time I'll be a french fry. Fries are faster."],
          idle: ['Hmm…', 'Thinking. It hurts.', 'Bishops go… diagonally? Really?'],
          draw_yes: ["A draw? Yes! At least I won't lose."],
          draw_no: ['No! I have a plan. Maybe.'],
        },
      },
    },
  },
  { id: 'pepik', kind: 'bot', level: 2, name: 'Pepík', elo: 400, avatar: '🧢', blunder: 0.5, depth: 1, movetime: 200, t: plain('Šachy hraje od včerejška.', 'Started playing chess yesterday.') },
  { id: 'mana', kind: 'bot', level: 3, name: 'Máňa', elo: 600, avatar: '🧶', blunder: 0.35, depth: 2, movetime: 250, t: plain('Hraje s babičkou každou neděli.', 'Plays with grandma every Sunday.') },
  { id: 'vasek', kind: 'bot', level: 4, name: 'Vašek', elo: 850, avatar: '⚽', blunder: 0.22, depth: 3, movetime: 300, t: plain('Útočí, i když nemá čím.', 'Attacks even with nothing to attack with.') },
  { id: 'aja', kind: 'bot', level: 5, name: 'Ája', elo: 1100, avatar: '🎧', blunder: 0.12, depth: 5, movetime: 300, t: plain('Zná pár zahájení nazpaměť.', 'Knows a few openings by heart.') },
  { id: 'honza', kind: 'bot', level: 6, name: 'Honza', elo: 1450, avatar: '♜', blunder: 0.03, uciElo: 1450, movetime: 400, t: plain('Klubový hráč. Nic nedaruje zadarmo.', 'Club player. Gives nothing away.') },
  { id: 'radek', kind: 'bot', level: 7, name: 'Radek', elo: 1700, avatar: '🧠', blunder: 0, uciElo: 1700, movetime: 500, t: plain('Počítá tři tahy dopředu.', 'Calculates three moves ahead.') },
  { id: 'lenka', kind: 'bot', level: 8, name: 'Lenka', elo: 1950, avatar: '🦊', blunder: 0, uciElo: 1950, movetime: 600, t: plain('Taktická liška.', 'A tactical fox.') },
  { id: 'profesor', kind: 'bot', level: 9, name: 'Profesor', elo: 2200, avatar: '🎓', blunder: 0, uciElo: 2200, movetime: 700, t: plain('Učí šachy na gymplu.', 'Teaches chess at high school.') },
  { id: 'mistr', kind: 'bot', level: 10, name: 'Mistr Petr', elo: 2400, avatar: '🏅', blunder: 0, uciElo: 2400, movetime: 800, t: plain('Mezinárodní mistr.', 'International Master.') },
  { id: 'velmistr', kind: 'bot', level: 11, name: 'Velmistr Novák', elo: 2650, avatar: '👑', blunder: 0, uciElo: 2650, movetime: 1000, t: plain('Velmistr. Hodně štěstí.', 'Grandmaster. Good luck.') },
  { id: 'mat', kind: 'bot', level: 12, name: 'Mat.', elo: 3000, avatar: '♞', blunder: 0, movetime: 1200, t: plain('Engine naplno. Nedá se porazit. Asi.', 'Full-strength engine. Unbeatable. Probably.') },

  // ===== Trenéři – hrají a komentují každý tvůj tah =====
  {
    id: 'gojo', kind: 'coach', level: 7, name: 'Satoru Gojo', elo: 1600, avatar: '∞', photo: 'avatars/gojo.jpg', blunder: 0.02, uciElo: 1600, movetime: 500,
    t: {
      cs: {
        desc: 'Nejsilnější trenér. Ví o tom. Komentuje každý tvůj tah.',
        quips: {
          start: ['Yo! Klid, jsem nejsilnější. Ale na tebe budu hodný. Možná.', 'Ukaž, co umíš. Já se mezitím nudím.'],
          capture: ['Domain Expansion: tvoje figurka je teď moje.', 'Díky, beru si to.'],
          lost_piece: ['Tu jsem tam nechal schválně. Jasně že schválně.', 'Hm. Ani Infinity to nezastavilo.'],
          check: ['Šach. Neschováš se.', 'Šach. Tohle jsem viděl i se zavázanýma očima.'],
          win: ['Jsem prostě nejsilnější. Ale fakt ses zlepšil!', 'Vyhrál jsem. Překvapení? Ne.'],
          lose: ['Cože?! Porazil jsi nejsilnějšího? …Respekt.', 'OK, tohle si zapíšu. Dobrá hra.'],
          idle: ['Sundám pásku z očí, ať tohle vidím líp.', 'Přemýšlej. Já počkám. Mám nekonečno času.'],
          draw_yes: ['Remíza? Dobře. I nejsilnější občas odpočívá.'],
          draw_no: ['Remíza? Se mnou? Ne-e.'],
        },
        coach: {
          best: ['Tohle je ono! Skoro jako já.', 'Nejlepší tah. Začínám se bát. Trochu.', 'Perfektní. Takhle se to dělá.'],
          good: ['Dobrý tah. Pokračuj.', 'Solidní. Nic proti.'],
          inaccuracy: ['Ujde to, ale lepší bylo {best}.', 'Hmm, nepřesnost. Zkus příště {best}.'],
          mistake: ['Au. Tohle ti Infinity nezachrání. Lepší byl {best}.', 'Chyba. Podívej se na {best}.'],
          blunder: ['Tys mi to právě daroval… Lepší bylo {best}.', 'Hrubka! Tohle jsem viděl i přes pásku. Správně {best}.'],
        },
      },
      en: {
        desc: 'The strongest coach. And he knows it. Comments on every move.',
        quips: {
          start: ["Yo! Relax, I'm the strongest. But I'll go easy on you. Maybe.", "Show me what you've got. I'll be bored meanwhile."],
          capture: ['Domain Expansion: your piece is mine now.', "Thanks, I'll take that."],
          lost_piece: ['I left that there on purpose. Obviously.', "Hm. Not even Infinity stopped that."],
          check: ["Check. You can't hide.", 'Check. Saw that one blindfolded.'],
          win: ["I'm just the strongest. But you really improved!", 'I won. Surprised? No.'],
          lose: ['What?! You beat the strongest? …Respect.', "OK, I'll remember that. Good game."],
          idle: ['Let me lift the blindfold to see this better.', "Take your time. I've got infinite time."],
          draw_yes: ['A draw? Fine. Even the strongest needs a break.'],
          draw_no: ['A draw? With me? Nope.'],
        },
        coach: {
          best: ["That's it! Almost like me.", "Best move. I'm getting scared. A little.", "Perfect. That's how it's done."],
          good: ['Good move. Keep going.', 'Solid. No complaints.'],
          inaccuracy: ['Not bad, but {best} was better.', 'Hmm, inaccuracy. Try {best} next time.'],
          mistake: ["Ouch. Infinity won't save you here. {best} was better.", 'Mistake. Look at {best}.'],
          blunder: ['You just gifted me that… {best} was better.', 'Blunder! Saw it through the blindfold. Correct was {best}.'],
        },
      },
    },
  },
  {
    id: 'jana', kind: 'coach', level: 3, name: 'Trenérka Jana', elo: 700, avatar: '🧑‍🏫', blunder: 0.25, depth: 2, movetime: 300,
    t: {
      cs: {
        desc: 'Trpělivá trenérka pro začátečníky. Hraje slaběji a všechno vysvětlí.',
        quips: {
          start: ['Ahoj! Zahraj si v klidu, budu ti radit.'],
          capture: ['Teď jsem ti sebrala figurku – hlídej si, co je napadené.'],
          lost_piece: ['Výborně, vzal jsi mi figurku!'],
          check: ['Šach! Musíš krále zachránit.'],
          win: ['Tentokrát jsem vyhrála já, ale šlo ti to. Zkusíme znova?'],
          lose: ['Gratuluju, vyhrál jsi! Jsem na tebe pyšná.'],
          idle: ['Než táhneš, podívej se, co soupeř napadá.'],
          draw_yes: ['Dobře, remíza je férový výsledek.'],
          draw_no: ['Ještě to dohrajeme, ať se něco naučíš.'],
        },
        coach: {
          best: ['Skvělý tah, přesně tohle bych zahrála.', 'Výborně!'],
          good: ['Dobrý tah.', 'To je v pořádku.'],
          inaccuracy: ['Není to chyba, ale {best} by byl o kousek lepší.'],
          mistake: ['Pozor, tohle je chyba. Lepší byl tah {best}.'],
          blunder: ['Ouha, tohle ztrácí hodně. Správně bylo {best}. Zkus vrátit tah.'],
        },
      },
      en: {
        desc: 'A patient coach for beginners. Plays softly and explains everything.',
        quips: {
          start: ["Hi! Take your time, I'll give you tips."],
          capture: ["I just took a piece – keep an eye on what's attacked."],
          lost_piece: ['Well done, you took my piece!'],
          check: ['Check! You need to save your king.'],
          win: ['I won this time, but you did well. Another one?'],
          lose: ["Congrats, you won! I'm proud of you."],
          idle: ["Before you move, look at what your opponent attacks."],
          draw_yes: ['Okay, a draw is a fair result.'],
          draw_no: ["Let's play it out so you learn something."],
        },
        coach: {
          best: ["Great move, exactly what I'd play.", 'Excellent!'],
          good: ['Good move.', "That's fine."],
          inaccuracy: ["Not a mistake, but {best} would be slightly better."],
          mistake: ['Careful, that is a mistake. {best} was better.'],
          blunder: ['Oops, that loses a lot. Correct was {best}. Try taking it back.'],
        },
      },
    },
  },
  {
    id: 'hugo', kind: 'coach', level: 9, name: 'Trenér Hugo', elo: 2100, avatar: '📋', blunder: 0, uciElo: 2100, movetime: 700,
    t: {
      cs: {
        desc: 'Přísný klubový trenér. Hraje naplno a nic nepromine.',
        quips: { start: ['Soustředění. Začínáme.'], win: ['Rozbor partie je povinný.'], lose: ['Dobře. Tohle byla poctivá výhra.'], check: ['Šach.'], idle: ['Kandidátní tahy. Pak počítej.'], draw_yes: ['Přijímám.'], draw_no: ['Ne. Hraj.'] },
        coach: { best: ['Přesně.', 'Správně.'], good: ['Přijatelné.'], inaccuracy: ['Nepřesné. {best}.'], mistake: ['Chyba. {best} a máš výhodu.'], blunder: ['Hrubá chyba. {best}. Takhle se partie nevyhrávají.'] },
      },
      en: {
        desc: 'Strict club coach. Plays at full strength and forgives nothing.',
        quips: { start: ["Focus. Let's begin."], win: ['Game review is mandatory.'], lose: ['Good. That was an honest win.'], check: ['Check.'], idle: ['Candidate moves. Then calculate.'], draw_yes: ['Accepted.'], draw_no: ['No. Play on.'] },
        coach: { best: ['Precise.', 'Correct.'], good: ['Acceptable.'], inaccuracy: ['Imprecise. {best}.'], mistake: ['Mistake. {best} and you are better.'], blunder: ["Blunder. {best}. That's not how games are won."] },
      },
    },
  },

  // ===== Hráči-osobnosti =====
  {
    id: 'gambit', kind: 'star', level: 6, name: 'Kapitán Gambit', elo: 1500, avatar: '🎥', blunder: 0.05, uciElo: 1500, movetime: 400,
    t: {
      cs: {
        desc: 'Šachový youtuber. Obětuje pěšce pro „obsah“ a všechno hlasitě komentuje.',
        quips: {
          start: ['ČAU LIDI! Dneska hrajeme proti tobě a bude to ŠÍLENÝ!', 'Nezapomeň dát like. Teda… táhni.'],
          capture: ['A on tam tu figurku prostě NECHAL! Neuvěřitelný!', 'Beru! Tohle dám do thumbnailu.'],
          lost_piece: ['NE NE NE NE. To byla oběť. Pro obsah.', 'Chat, viděli jste to? Já ne.'],
          check: ['ŠACH! Chat se právě zbláznil!'], win: ['GG! Tohle bude video týdne.'], lose: ['Tohle stříhnem. Nikdo to neuvidí.'],
          idle: ['Co tady hraje velmistr? …Já taky nevím.'], draw_yes: ['Remíza? Pro video dobrý konec.'], draw_no: ['Remíza? To by nikdo nesledoval!'],
        },
      },
      en: {
        desc: 'Chess YouTuber. Sacrifices pawns "for content" and comments everything loudly.',
        quips: {
          start: ["WHAT'S UP GUYS! Today we're playing YOU and it's gonna be INSANE!", 'Smash that like button. I mean… make a move.'],
          capture: ['He just LEFT the piece there! Unbelievable!', "Taking it! That's going in the thumbnail."],
          lost_piece: ['NO NO NO NO. That was a sacrifice. For content.', "Chat, did you see that? I didn't."],
          check: ['CHECK! Chat is going wild!'], win: ["GG! That's video of the week."], lose: ["We're cutting that. Nobody will see it."],
          idle: ['What does a grandmaster play here? …I have no idea either.'], draw_yes: ['A draw? Good ending for the video.'], draw_no: ['A draw? Nobody would watch that!'],
        },
      },
    },
  },
  {
    id: 'max', kind: 'star', level: 11, name: 'Šampion Max', elo: 2750, avatar: '🏆', blunder: 0, uciElo: 2750, movetime: 1000,
    t: {
      cs: { desc: 'Mistr světa v klidu. Vymačká výhru i z remízové koncovky.', quips: { start: ['Ahoj. Hodně štěstí.'], capture: ['Hm.'], lost_piece: ['Zajímavé.'], check: ['Šach.'], win: ['Dobrá partie. Koncovka byla rozhodující.'], lose: ['Gratuluju. To se mi nestává často.'], idle: ['Remíza? Ne. Hrajeme dál.', 'Tohle je jen lepší koncovka. Pro mě.'], draw_yes: ['Dobře. Remíza.'], draw_no: ['Ne. Ještě to zkusím.'] } },
      en: { desc: 'A calm world champion. Squeezes wins out of drawn endgames.', quips: { start: ['Hi. Good luck.'], capture: ['Hm.'], lost_piece: ['Interesting.'], check: ['Check.'], win: ['Good game. The endgame decided it.'], lose: ["Congrats. That doesn't happen often."], idle: ['Draw? No. We play on.', 'This is just a better endgame. For me.'], draw_yes: ['Fine. Draw.'], draw_no: ["No. I'll keep trying."] } },
    },
  },
  {
    id: 'kouzelnik', kind: 'star', level: 9, name: 'Kouzelník Kryštof', elo: 2150, avatar: '🪄', blunder: 0.04, uciElo: 2150, movetime: 600,
    t: {
      cs: { desc: 'Obětuje figury jak na běžícím pásu. Hlavně ať je to hezké.', quips: { start: ['Šachovnice je jeviště. Představení začíná!'], capture: ['Abrakadabra – a figurka je pryč.'], lost_piece: ['Oběť! Uvidíš za tři tahy.', 'Tohle nebyla chyba, to byl trik.'], check: ['Šach! A teď pozor na kouzlo.'], win: ['Ta-dá! 🎩'], lose: ['Kouzlo se nepovedlo. Potlesk pro tebe.'], idle: ['Co kdybych obětoval dámu? Jen tak.'], draw_yes: ['Remíza – kouzlo zmizení výsledku!'], draw_no: ['Ještě mám jedno kouzlo v rukávu.'] } },
      en: { desc: 'Sacrifices pieces like a conveyor belt. As long as it looks pretty.', quips: { start: ['The board is a stage. The show begins!'], capture: ["Abracadabra – and it's gone."], lost_piece: ["A sacrifice! You'll see in three moves.", "That wasn't a mistake, it was a trick."], check: ['Check! Now watch the magic.'], win: ['Ta-da! 🎩'], lose: ['The trick failed. A round of applause for you.'], idle: ['What if I sacrificed my queen? Just because.'], draw_yes: ['A draw – the vanishing result trick!'], draw_no: ['I still have one trick up my sleeve.'] } },
    },
  },
  {
    id: 'sara', kind: 'star', level: 7, name: 'Speedrun Sára', elo: 1750, avatar: '⚡', blunder: 0.03, uciElo: 1750, movetime: 150,
    t: {
      cs: { desc: 'Bleskovkářka. Táhne dřív, než dotáhneš ty.', quips: { start: ['Rychle, rychle, nemám celý den!'], capture: ['Hotovo. Další.'], lost_piece: ['Misclick. Fakt.'], check: ['Šach. Pospěš si.'], win: ['Any% speedrun – nový rekord!'], lose: ['GG, odveta, hned teď!'], idle: ['Tik tak, tik tak…'], draw_yes: ['Jo, remíza, jdem na další!'], draw_no: ['Ne, není čas na remízy!'] } },
      en: { desc: 'Blitz addict. Moves before you finish yours.', quips: { start: ["Quick, quick, I don't have all day!"], capture: ['Done. Next.'], lost_piece: ['Misclick. Really.'], check: ['Check. Hurry up.'], win: ['Any% speedrun – new record!'], lose: ['GG, rematch, right now!'], idle: ['Tick tock, tick tock…'], draw_yes: ['Yep, draw, next game!'], draw_no: ['No time for draws!'] } },
    },
  },
  {
    id: 'bozena', kind: 'star', level: 4, name: 'Babička Božena', elo: 900, avatar: '👵', blunder: 0.18, depth: 3, movetime: 400,
    t: {
      cs: { desc: 'Hraje pomalu, u čaje. Ale střelce umí.', quips: { start: ['Pojď, broučku, zahrajem si. Dáš si buchtu?'], capture: ['Tohle si babička vezme, jo?'], lost_piece: ['Jejda, to jsem neviděla. Brýle, kde mám brýle?'], check: ['Šach, broučku!'], win: ['No vidíš, babička to ještě umí.'], lose: ['Ty jsi ale šikovnej! Tady máš buchtu.'], idle: ['Počkej, dolívám čaj…'], draw_yes: ['Remíza a jdeme na buchty.'], draw_no: ['Ale kdepák, ještě si zahrajem.'] } },
      en: { desc: 'Plays slowly over tea. But knows her bishops.', quips: { start: ['Come, sweetie, let\'s play. Fancy a bun?'], capture: ["Grandma's taking this one, okay?"], lost_piece: ["Oh dear, didn't see that. Where are my glasses?"], check: ['Check, sweetie!'], win: ['See, grandma still has it.'], lose: ["Aren't you clever! Here, have a bun."], idle: ['Hold on, topping up my tea…'], draw_yes: ["A draw, and then buns."], draw_no: ["Oh no, let's keep playing."] } },
    },
  },
];

/** Vlastní soupeř => Bot */
function fromCustom(c: CustomBotData): Bot {
  const level = c.elo < 500 ? 1 : c.elo < 900 ? 3 : c.elo < 1300 ? 5 : c.elo < 1800 ? 7 : c.elo < 2300 ? 9 : 11;
  const lines = Object.fromEntries(Object.entries(c.lines).filter(([, v]) => v.length)) as BotText['quips'];
  const text: BotText = { desc: c.desc, quips: lines };
  return {
    id: c.id, kind: c.kind, level, name: c.name, elo: c.elo, avatar: c.avatar || '🙂', photo: c.photo, custom: true,
    blunder: c.elo < 1300 ? Math.max(0.03, (1300 - c.elo) / 1500) : 0,
    depth: c.elo < 1300 ? Math.max(1, Math.round(c.elo / 260)) : undefined,
    uciElo: c.elo >= 1350 ? c.elo : undefined,
    movetime: 500,
    t: { cs: text, en: text },
  };
}

export function allBots(): Bot[] {
  return [...BUILTIN_BOTS, ...customBotsStore.get().map(fromCustom)];
}
export const BOTS = BUILTIN_BOTS;
export const botById = (id: string) => allBots().find((b) => b.id === id) ?? BUILTIN_BOTS[0];
export const botText = (b: Bot) => b.t[lang()] ?? b.t.cs;

/** Obecné hlášky, když bot nemá vlastní. */
const GENERIC: Record<'cs' | 'en', Record<QuipEvent, string[]>> = {
  cs: {
    start: ['Tak jdeme na to!', 'Hodně štěstí. Budeš ho potřebovat.'],
    capture: ['Děkuju za dárek!', 'Tohle si beru.', 'TVŮJ PĚŠEC JE MŮJ!'],
    lost_piece: ['Hmm, to jsem neviděl.', 'Ups.', 'To byl plán. Asi.'],
    check: ['Šach!', 'Pozor na krále!'],
    win: ['GG! Zkus to znova.'],
    lose: ['GG. Zasloužená výhra.'],
    idle: ['Hmm…', 'Zajímavé…'],
    draw_yes: ['Dobře, remíza.'],
    draw_no: ['Ne, hrajeme dál.'],
  },
  en: {
    start: ["Let's go!", "Good luck. You'll need it."],
    capture: ['Thanks for the gift!', "I'll take that.", 'YOUR PAWN IS MINE!'],
    lost_piece: ["Hmm, didn't see that.", 'Oops.', 'That was the plan. Probably.'],
    check: ['Check!', 'Watch your king!'],
    win: ['GG! Try again.'],
    lose: ['GG. Well deserved.'],
    idle: ['Hmm…', 'Interesting…'],
    draw_yes: ['Okay, draw.'],
    draw_no: ['No, we play on.'],
  },
};

const GENERIC_COACH: Record<'cs' | 'en', Record<Grade, string[]>> = {
  cs: { best: ['Nejlepší tah!'], good: ['Dobrý tah.'], inaccuracy: ['Nepřesnost. Lepší byl {best}.'], mistake: ['Chyba. Lepší byl {best}.'], blunder: ['Hrubá chyba! Lepší byl {best}.'] },
  en: { best: ['Best move!'], good: ['Good move.'], inaccuracy: ['Inaccuracy. {best} was better.'], mistake: ['Mistake. {best} was better.'], blunder: ['Blunder! {best} was better.'] },
};

const pick = (l: string[]) => l[Math.floor(Math.random() * l.length)];

export function quip(bot: Bot, ev: QuipEvent): string {
  const own = botText(bot).quips?.[ev];
  return pick(own?.length ? own : GENERIC[lang()][ev]);
}

export function coachLine(bot: Bot, grade: Grade, best: string): string {
  const own = botText(bot).coach?.[grade];
  return pick(own?.length ? own : GENERIC_COACH[lang()][grade]).replace('{best}', best);
}

/** Odpovědi bota na rychlé hlášky hráče */
export const QUICK_CHAT: { cs: string; en: string; reply: { cs: string[]; en: string[] } }[] = [
  { cs: 'GG', en: 'GG', reply: { cs: ['GG!', 'GG, dobrá hra.'], en: ['GG!', 'GG, good game.'] } },
  { cs: 'LOL', en: 'LOL', reply: { cs: ['😂', 'Co je tu k smíchu?'], en: ['😂', "What's so funny?"] } },
  { cs: 'Bruh', en: 'Bruh', reply: { cs: ['Bruh.', '…bruh 😐'], en: ['Bruh.', '…bruh 😐'] } },
  { cs: 'Hezký tah!', en: 'Nice move!', reply: { cs: ['Díky!', 'Já vím 😎'], en: ['Thanks!', 'I know 😎'] } },
  { cs: 'To byl plán', en: 'That was the plan', reply: { cs: ['Jasně… 🙄', 'Tomu nevěřím.'], en: ['Sure… 🙄', "I don't believe it."] } },
  { cs: 'Ups', en: 'Oops', reply: { cs: ['Hehe.', 'Děkuju!'], en: ['Hehe.', 'Thank you!'] } },
  { cs: 'Pospěš si', en: 'Hurry up', reply: { cs: ['Přemýšlím!', 'Klid, šachy nejsou závod.'], en: ['Thinking!', "Relax, chess isn't a race."] } },
];

/** Soupeř mluví vždy (trenéři, osobnosti, Bramborák, vlastní); ostatní boti jen ve funny stylech. */
export const alwaysTalks = (b: Bot) => b.kind !== 'bot' || !!botText(b).quips;

/** Ztráta v centipěšcích => známka tahu */
export function gradeMove(loss: number, wasBest: boolean): Grade {
  if (wasBest || loss <= 15) return 'best';
  if (loss < 50) return 'good';
  if (loss < 120) return 'inaccuracy';
  if (loss < 300) return 'mistake';
  return 'blunder';
}

export const GRADE_LABEL: Record<Grade, { cs: string; en: string; icon: string; color: string }> = {
  best: { cs: 'Nejlepší', en: 'Best', icon: '★', color: '#5FBF7A' },
  good: { cs: 'Dobrý', en: 'Good', icon: '✓', color: '#9BD67E' },
  inaccuracy: { cs: 'Nepřesnost', en: 'Inaccuracy', icon: '?!', color: '#E0C23B' },
  mistake: { cs: 'Chyba', en: 'Mistake', icon: '?', color: '#E0893B' },
  blunder: { cs: 'Hrubá chyba', en: 'Blunder', icon: '??', color: '#E0524A' },
};

/** Kampaň: žebříček soupeřů od nejslabšího. */
export const CAMPAIGN = ['bramborak', 'pepik', 'mana', 'jana', 'vasek', 'bozena', 'aja', 'honza', 'gambit', 'gojo', 'radek', 'sara', 'lenka', 'hugo', 'kouzelnik', 'profesor', 'mistr', 'velmistr', 'max', 'mat'];
