// Lekce pro začátečníky, trénink zahájení a koncovky. Všechno offline.
import type { Text } from '../i18n';

export type LessonStep =
  | { type: 'stars'; fen: string; stars: string[]; text: Text }
  | { type: 'puzzle'; fen: string; moves: string[]; last?: string; text: Text };

export interface Lesson {
  id: string;
  icon: string;
  name: Text;
  steps: LessonStep[];
}

export const LESSONS: Lesson[] = [
  {
    id: 'rook', icon: '♜', name: { cs: 'Věž', en: 'The rook' },
    steps: [{ type: 'stars', fen: '7k/8/8/8/8/8/8/R6K w - - 0 1', stars: ['a6', 'd6', 'd2'], text: { cs: 'Věž chodí rovně – po řadách a sloupcích, libovolně daleko. Seber všechny hvězdičky.', en: 'The rook moves in straight lines – along ranks and files, any distance. Collect all the stars.' } }],
  },
  {
    id: 'bishop', icon: '♝', name: { cs: 'Střelec', en: 'The bishop' },
    steps: [{ type: 'stars', fen: '7k/8/8/8/8/8/8/2B4K w - - 0 1', stars: ['f4', 'd6', 'b8'], text: { cs: 'Střelec chodí šikmo a zůstává pořád na polích stejné barvy.', en: 'The bishop moves diagonally and always stays on the same colour.' } }],
  },
  {
    id: 'queen', icon: '♛', name: { cs: 'Dáma', en: 'The queen' },
    steps: [{ type: 'stars', fen: '7k/8/8/8/8/8/8/K2Q4 w - - 0 1', stars: ['d5', 'g2', 'b7'], text: { cs: 'Dáma umí jako věž i jako střelec. Je to nejsilnější figura.', en: 'The queen moves like a rook and a bishop. She is the strongest piece.' } }],
  },
  {
    id: 'knight', icon: '♞', name: { cs: 'Jezdec', en: 'The knight' },
    steps: [{ type: 'stars', fen: '7k/8/8/8/8/8/8/1N5K w - - 0 1', stars: ['c3', 'e4', 'f6'], text: { cs: 'Jezdec skáče do písmene L (2 + 1) a jako jediný umí přeskakovat figury.', en: 'The knight jumps in an L shape (2 + 1) and is the only piece that can jump over others.' } }],
  },
  {
    id: 'king', icon: '♚', name: { cs: 'Král', en: 'The king' },
    steps: [{ type: 'stars', fen: '7k/8/8/8/8/8/8/4K3 w - - 0 1', stars: ['d2', 'd3', 'e4'], text: { cs: 'Král chodí o jedno pole libovolným směrem. Nesmí vstoupit na napadené pole.', en: 'The king moves one square in any direction. It may never step into check.' } }],
  },
  {
    id: 'pawn', icon: '♟', name: { cs: 'Pěšec', en: 'The pawn' },
    steps: [
      { type: 'stars', fen: '7k/8/8/8/8/8/4P3/7K w - - 0 1', stars: ['e4', 'e5', 'e6'], text: { cs: 'Pěšec chodí jen dopředu. Z výchozího pole smí o dvě pole.', en: 'Pawns only move forward. From their starting square they may move two squares.' } },
      { type: 'puzzle', fen: '7k/4P3/8/8/8/8/8/7K w - - 0 1', moves: ['e7e8q'], text: { cs: 'Když pěšec dojde na konec, promění se – nejčastěji v dámu. Proměň ho!', en: 'When a pawn reaches the last rank it promotes – usually to a queen. Promote it!' } },
    ],
  },
  {
    id: 'capture', icon: '⚔', name: { cs: 'Braní', en: 'Capturing' },
    steps: [
      { type: 'puzzle', fen: '7k/8/8/3q4/8/8/8/3R2K1 w - - 0 1', moves: ['d1d5'], text: { cs: 'Figury berou tak, jak chodí. Seber černou dámu!', en: 'Pieces capture the way they move. Capture the black queen!' } },
      { type: 'puzzle', fen: '7k/8/8/3r4/4P3/8/8/6K1 w - - 0 1', moves: ['e4d5'], text: { cs: 'Pěšec bere šikmo dopředu. Vezmi věž.', en: 'Pawns capture diagonally forward. Take the rook.' } },
    ],
  },
  {
    id: 'castling', icon: '🏰', name: { cs: 'Rošáda', en: 'Castling' },
    steps: [{ type: 'puzzle', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', moves: ['e1g1'], text: { cs: 'Rošáda schová krále. Král skočí o dvě pole k věži a věž ho přeskočí. Zahraj malou rošádu (král na g1).', en: 'Castling tucks your king away. The king moves two squares towards a rook and the rook jumps over. Castle kingside (king to g1).' } }],
  },
  {
    id: 'enpassant', icon: '↗', name: { cs: 'Braní mimochodem', en: 'En passant' },
    steps: [{ type: 'puzzle', fen: 'rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3', moves: ['e5d6'], last: 'd7d5', text: { cs: 'Černý pěšec skočil o dvě pole vedle tvého. Hned teď ho můžeš vzít „mimochodem“ – jako by šel jen o jedno.', en: 'Black’s pawn jumped two squares next to yours. Right now you can capture it "en passant" – as if it moved one square.' } }],
  },
  {
    id: 'mate', icon: '#', name: { cs: 'Šach a mat', en: 'Check and mate' },
    steps: [
      { type: 'puzzle', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', moves: ['d1d8'], text: { cs: 'Mat = král je v šachu a nemá kam utéct. Dej mat věží na zadní řadě.', en: 'Checkmate = the king is in check and cannot escape. Mate with the rook on the back rank.' } },
      { type: 'puzzle', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', moves: ['h5f7'], text: { cs: 'Slavný školácký mat. Najdi ho!', en: "The famous Scholar's mate. Find it!" } },
    ],
  },
];

export interface OpeningLine {
  id: string;
  name: Text;
  side: 'w' | 'b';
  moves: string[];
  desc: Text;
}

export const OPENINGS: OpeningLine[] = [
  { id: 'italian', name: { cs: 'Italská hra', en: 'Italian Game' }, side: 'w', moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d4 e5d4 c3d4 c5b4'.split(' '), desc: { cs: 'Rychlý vývin a tlak na f7.', en: 'Fast development and pressure on f7.' } },
  { id: 'ruy', name: { cs: 'Španělská hra', en: 'Ruy Lopez' }, side: 'w', moves: 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8'.split(' '), desc: { cs: 'Klasika velmistrů – dlouhodobý tlak.', en: 'A grandmaster classic – long-term pressure.' } },
  { id: 'qgd', name: { cs: 'Dámský gambit', en: "Queen's Gambit" }, side: 'w', moves: 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3'.split(' '), desc: { cs: 'Bílý nabízí pěšce za střed.', en: 'White offers a pawn for the centre.' } },
  { id: 'london', name: { cs: 'Londýnský systém', en: 'London System' }, side: 'w', moves: 'd2d4 d7d5 c1f4 g8f6 e2e3 e7e6 g1f3 c7c5 c2c3 b8c6 b1d2 f8d6 f4g3 e8g8 f1d3'.split(' '), desc: { cs: 'Pevná sestava, která funguje skoro proti všemu.', en: 'A solid setup that works against almost anything.' } },
  { id: 'english', name: { cs: 'Anglická hra', en: 'English Opening' }, side: 'w', moves: 'c2c4 e7e5 b1c3 g8f6 g2g3 d7d5 c4d5 f6d5 f1g2 d5b6 g1f3 b8c6'.split(' '), desc: { cs: 'Obrácená sicilská – kontrola pole d5.', en: 'A reversed Sicilian – control of d5.' } },
  { id: 'najdorf', name: { cs: 'Sicilská – Najdorf', en: 'Sicilian Najdorf' }, side: 'b', moves: 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6'.split(' '), desc: { cs: 'Ostrá obrana pro útočníky.', en: 'A sharp defence for attackers.' } },
  { id: 'french', name: { cs: 'Francouzská obrana', en: 'French Defence' }, side: 'b', moves: 'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7 e4e5 f6d7 g5e7 d8e7'.split(' '), desc: { cs: 'Pevný řetěz pěšců a protiúder na střed.', en: 'A solid pawn chain and counter-attack on the centre.' } },
  { id: 'carokann', name: { cs: 'Caro-Kann', en: 'Caro-Kann' }, side: 'b', moves: 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6 h2h4 h7h6 g1f3 b8d7'.split(' '), desc: { cs: 'Bezpečná obrana s dobrým střelcem.', en: 'A safe defence with a good bishop.' } },
  { id: 'scandi', name: { cs: 'Skandinávská obrana', en: 'Scandinavian' }, side: 'b', moves: 'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6 g1f3 c8f5'.split(' '), desc: { cs: 'Okamžitý útok na střed.', en: 'Hit the centre immediately.' } },
  { id: 'kid', name: { cs: 'Královská indická', en: "King's Indian" }, side: 'b', moves: 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5'.split(' '), desc: { cs: 'Nech bílého obsadit střed a pak zaútoč na krále.', en: 'Let White take the centre, then attack the king.' } },
  { id: 'slav', name: { cs: 'Slovanská obrana', en: 'Slav Defence' }, side: 'b', moves: 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4 a2a4 c8f5'.split(' '), desc: { cs: 'Pevná odpověď na dámský gambit.', en: "A rock-solid answer to the Queen's Gambit." } },
];

export interface Endgame {
  id: string;
  name: Text;
  fen: string;
  goal: 'win' | 'draw';
  desc: Text;
}

export const ENDGAMES: Endgame[] = [
  { id: 'kq', name: { cs: 'Dáma a král proti králi', en: 'King & queen vs king' }, fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', goal: 'win', desc: { cs: 'Zatlač krále na okraj a dej mat. Pozor na pat!', en: 'Push the king to the edge and mate. Beware of stalemate!' } },
  { id: 'kr', name: { cs: 'Věž a král proti králi', en: 'King & rook vs king' }, fen: '8/8/8/4k3/8/8/8/4K2R w - - 0 1', goal: 'win', desc: { cs: 'Krabice: věž odřezává krále, tvůj král pomáhá.', en: 'The box method: the rook cuts off the king, your king helps.' } },
  { id: 'kbb', name: { cs: 'Dva střelci', en: 'Two bishops' }, fen: '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1', goal: 'win', desc: { cs: 'Střelci vedle sebe tvoří zeď. Mat v rohu.', en: 'Bishops side by side form a wall. Mate in a corner.' } },
  { id: 'kpk', name: { cs: 'Pěšec s králem vpředu', en: 'Pawn with king in front' }, fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', goal: 'win', desc: { cs: 'Král před pěšcem na 6. řadě vyhrává. Doveď pěšce do dámy.', en: 'A king in front of its pawn on the 6th rank wins. Promote it.' } },
  { id: 'kpk_def', name: { cs: 'Obrana proti pěšci', en: 'Defending against a pawn' }, fen: '8/4k3/8/4P3/4K3/8/8/8 b - - 0 1', goal: 'draw', desc: { cs: 'Hraješ černými. Drž opozici a udělej remízu.', en: 'You play Black. Keep the opposition and hold the draw.' } },
  { id: 'lucena', name: { cs: 'Lucenova pozice', en: 'Lucena position' }, fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', goal: 'win', desc: { cs: 'Postav „most“ věží a doveď pěšce do dámy.', en: 'Build a bridge with your rook and promote.' } },
  { id: 'philidor', name: { cs: 'Philidorova pozice', en: 'Philidor position' }, fen: '3k4/8/r7/3PK3/8/8/8/7R b - - 0 1', goal: 'draw', desc: { cs: 'Hraješ černými. Věž drží 6. řadu, pak šachuje zezadu.', en: 'You play Black. Keep your rook on the 6th rank, then check from behind.' } },
];
