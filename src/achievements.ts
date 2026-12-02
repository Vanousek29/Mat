// Odznaky a odemykání stylů.
import { statsStore, settingsStore, type Stats } from './store/storage';
import type { Text } from './i18n';
import { CAMPAIGN } from './chess/bots';
import type { Theme } from './theme/themes';
import { haptic, sfx } from './fx';

export interface Achievement {
  id: string;
  icon: string;
  name: Text;
  desc: Text;
  test: (s: Stats) => boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_win', icon: '🏁', name: { cs: 'První výhra', en: 'First win' }, desc: { cs: 'Poraž libovolného bota.', en: 'Beat any bot.' }, test: (s) => s.wins >= 1 },
  { id: 'beat_bramborak', icon: '🥔', name: { cs: 'Kaše', en: 'Mashed' }, desc: { cs: 'Poraž Bramboráka.', en: 'Beat Potato Pete.' }, test: (s) => s.beaten.includes('bramborak') },
  { id: 'beat_gojo', icon: '∞', name: { cs: 'Nejsilnější? Já!', en: 'The strongest? Me!' }, desc: { cs: 'Poraž Satoru Gojo.', en: 'Beat Satoru Gojo.' }, test: (s) => s.beaten.includes('gojo') },
  { id: 'beat_max', icon: '🏆', name: { cs: 'Nový šampion', en: 'New champion' }, desc: { cs: 'Poraž Šampiona Maxe.', en: 'Beat Champion Max.' }, test: (s) => s.beaten.includes('max') },
  { id: 'beat_mat', icon: '♞', name: { cs: 'Nemožné', en: 'Impossible' }, desc: { cs: 'Poraž engine Mat.', en: 'Beat the Mat. engine.' }, test: (s) => s.beaten.includes('mat') },
  { id: 'wins_10', icon: '🔟', name: { cs: 'Desítka', en: 'Ten wins' }, desc: { cs: 'Vyhraj 10 partií.', en: 'Win 10 games.' }, test: (s) => s.wins >= 10 },
  { id: 'elo_1200', icon: '📈', name: { cs: 'Elo 1200', en: 'Elo 1200' }, desc: { cs: 'Dosáhni ratingu 1200.', en: 'Reach a 1200 rating.' }, test: (s) => s.elo >= 1200 },
  { id: 'elo_1600', icon: '🚀', name: { cs: 'Elo 1600', en: 'Elo 1600' }, desc: { cs: 'Dosáhni ratingu 1600.', en: 'Reach a 1600 rating.' }, test: (s) => s.elo >= 1600 },
  { id: 'puzzles_10', icon: '🧩', name: { cs: 'Řešitel', en: 'Solver' }, desc: { cs: 'Vyřeš 10 úloh.', en: 'Solve 10 puzzles.' }, test: (s) => s.solved.length >= 10 },
  { id: 'puzzles_50', icon: '🧠', name: { cs: 'Taktik', en: 'Tactician' }, desc: { cs: 'Vyřeš 50 úloh.', en: 'Solve 50 puzzles.' }, test: (s) => s.solved.length >= 50 },
  { id: 'puzzles_200', icon: '🦉', name: { cs: 'Mozek', en: 'Big brain' }, desc: { cs: 'Vyřeš 200 úloh.', en: 'Solve 200 puzzles.' }, test: (s) => s.solved.length >= 200 },
  { id: 'streak_3', icon: '🔥', name: { cs: '3 dny v řadě', en: '3-day streak' }, desc: { cs: 'Řeš úlohy 3 dny po sobě.', en: 'Solve puzzles 3 days in a row.' }, test: (s) => s.streak.count >= 3 },
  { id: 'streak_7', icon: '📅', name: { cs: 'Týden v řadě', en: '7-day streak' }, desc: { cs: 'Řeš úlohy 7 dní po sobě.', en: 'Solve puzzles 7 days in a row.' }, test: (s) => s.streak.count >= 7 },
  { id: 'rush_15', icon: '⏱️', name: { cs: 'Rychlík', en: 'Speedster' }, desc: { cs: 'Získej 15 bodů v Puzzle Rush.', en: 'Score 15 in Puzzle Rush.' }, test: (s) => s.rushBest >= 15 },
  { id: 'rush_25', icon: '⚡', name: { cs: 'Blesk', en: 'Lightning' }, desc: { cs: 'Získej 25 bodů v Puzzle Rush.', en: 'Score 25 in Puzzle Rush.' }, test: (s) => s.rushBest >= 25 },
  { id: 'lessons_all', icon: '🎓', name: { cs: 'Absolvent', en: 'Graduate' }, desc: { cs: 'Projdi všechny lekce.', en: 'Finish all lessons.' }, test: (s) => s.lessonsDone.length >= 10 },
  { id: 'openings_5', icon: '📖', name: { cs: 'Teoretik', en: 'Theorist' }, desc: { cs: 'Nauč se 5 zahájení.', en: 'Learn 5 openings.' }, test: (s) => s.openingsDone.length >= 5 },
  { id: 'endgames_all', icon: '♔', name: { cs: 'Koncovkář', en: 'Endgame expert' }, desc: { cs: 'Zvládni všechny koncovky.', en: 'Master all endgames.' }, test: (s) => s.endgamesDone.length >= 7 },
  { id: 'variant_win', icon: '🎲', name: { cs: 'Jiné šachy', en: 'Different chess' }, desc: { cs: 'Vyhraj partii ve variantě.', en: 'Win a variant game.' }, test: (s) => s.variantWins >= 1 },
  { id: 'campaign_half', icon: '🗺️', name: { cs: 'Půlka cesty', en: 'Halfway there' }, desc: { cs: 'Dojdi v kampani do poloviny.', en: 'Reach the middle of the campaign.' }, test: (s) => s.campaign >= CAMPAIGN.length / 2 },
  { id: 'campaign_done', icon: '👑', name: { cs: 'Král šachovnice', en: 'King of the board' }, desc: { cs: 'Dokonči celou kampaň.', en: 'Finish the whole campaign.' }, test: (s) => s.campaign >= CAMPAIGN.length },
  { id: 'accuracy_90', icon: '🎯', name: { cs: 'Přesnost 90 %', en: '90% accuracy' }, desc: { cs: 'Vyhraj partii s přesností aspoň 90 % (podle rozboru).', en: 'Win a game with 90%+ accuracy (game review).' }, test: () => false },
  { id: 'fast_mate', icon: '💨', name: { cs: 'Rychlý mat', en: 'Quick mate' }, desc: { cs: 'Dej mat do 20 tahů.', en: 'Checkmate within 20 moves.' }, test: () => false },
];

/** Projde podmínky a přidá nové odznaky. Vrací nově získané. */
export function checkAchievements(extra: string[] = []): Achievement[] {
  const s = statsStore.get();
  const got = new Set(s.achievements);
  const fresh = ACHIEVEMENTS.filter((a) => !got.has(a.id) && (extra.includes(a.id) || a.test(s)));
  if (fresh.length) {
    statsStore.set((x) => ({ ...x, achievements: [...x.achievements, ...fresh.map((a) => a.id)] }));
    sfx('win');
    haptic('success');
    toastListeners.forEach((l) => l(fresh));
  }
  return fresh;
}

const toastListeners = new Set<(a: Achievement[]) => void>();
export function onAchievement(cb: (a: Achievement[]) => void) {
  toastListeners.add(cb);
  return () => {
    toastListeners.delete(cb);
  };
}

export function isThemeUnlocked(t: Theme, s: Stats = statsStore.get()): boolean {
  if (!t.unlock || settingsStore.get().unlockAll) return true;
  if (t.unlock.type === 'achievement') return s.achievements.includes(t.unlock.id);
  return s.campaign >= t.unlock.step;
}

export function unlockText(t: Theme): Text {
  if (!t.unlock) return { cs: '', en: '' };
  if (t.unlock.type === 'campaign') return { cs: `Dojdi v kampani na ${t.unlock.step}. stupeň.`, en: `Reach campaign step ${t.unlock.step}.` };
  const id = t.unlock.id;
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  return a ? { cs: `Odznak „${a.name.cs}“: ${a.desc.cs}`, en: `Badge "${a.name.en}": ${a.desc.en}` } : { cs: '', en: '' };
}
