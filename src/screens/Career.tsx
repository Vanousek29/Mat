import { useState } from 'react';
import { BotAvatar, TopBar } from '../components/ui';
import { botById, botText, CAMPAIGN } from '../chess/bots';
import { replayMoves, VARIANTS } from '../chess/rules';
import { deleteGame, gamesStore, newId, saveGame, settingsStore, statsStore, useStore, type SavedGame } from '../store/storage';
import { navigate } from '../router';
import { useL } from '../i18n';
import { shareText } from '../share';
import { THEMES } from '../theme/themes';

// ===== Kampaň =====
export function Campaign() {
  const L = useL();
  const stats = useStore(statsStore);
  const rewards: Record<number, string> = {};
  for (const t of THEMES) if (t.unlock?.type === 'campaign') rewards[t.unlock.step] = t.name[L.lang];

  function play(i: number) {
    const bot = botById(CAMPAIGN[i]);
    const g: SavedGame = {
      id: newId(), mode: 'bot', botId: bot.id, playerColor: Math.random() < 0.5 ? 'w' : 'b', moves: [], timeId: 'none', clock: null,
      campaign: true, createdAt: Date.now(), updatedAt: Date.now(),
    };
    saveGame(g);
    navigate('game/' + g.id);
  }

  return (
    <div className="screen">
      <TopBar title={L('Kampaň', 'Campaign')} sub={`${Math.min(stats.campaign, CAMPAIGN.length)}/${CAMPAIGN.length}`} onBack={() => navigate('', true)} />
      <main className="scroll pad">
        <p className="muted small">{L('Poraz soupeře jednoho po druhém. Na některých stupních odemkneš nové styly.', 'Beat opponents one by one. Some steps unlock new styles.')}</p>
        <div className="ladder">
          {CAMPAIGN.map((id, i) => {
            const b = botById(id);
            const state = i < stats.campaign ? 'done' : i === stats.campaign ? 'current' : 'locked';
            return (
              <div key={id} className={'rung ' + state}>
                <span className="rung-n">{i + 1}</span>
                <span className={'bot-av' + (b.photo ? ' photo' : '')}>{state === 'locked' ? '🔒' : <BotAvatar bot={b} />}</span>
                <span className="grow">
                  <span className="strong block">{state === 'locked' ? '???' : b.name} <span className="muted small">{b.elo}</span></span>
                  {state !== 'locked' && <span className="muted small">{botText(b).desc}</span>}
                  {rewards[i + 1] && <span className="reward">🎁 {L('Odměna', 'Reward')}: {rewards[i + 1]}</span>}
                </span>
                {state === 'current' && <button className="btn btn-primary btn-small" onClick={() => play(i)}>{L('Hrát', 'Play')}</button>}
                {state === 'done' && <span className="check on">✓</span>}
              </div>
            );
          })}
        </div>
        {stats.campaign >= CAMPAIGN.length && <p className="center good strong">{L('Kampaň dokončena! Jsi král šachovnice. 👑', 'Campaign complete! You are the king of the board. 👑')}</p>}
      </main>
    </div>
  );
}

// ===== Historie partií + PGN =====
export function gameToPgn(g: SavedGame, playerName: string): string {
  const v = g.variant ?? 'standard';
  const r = replayMoves(g.moves, g.startFen, v);
  const bot = g.botId ? botById(g.botId) : null;
  const white = g.mode === 'bot' ? (g.playerColor === 'w' ? playerName : bot!.name) : 'White';
  const black = g.mode === 'bot' ? (g.playerColor === 'b' ? playerName : bot!.name) : 'Black';
  const d = new Date(g.createdAt);
  const date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  const variantName: Record<string, string> = { standard: 'Standard', chess960: 'Chess960', kingofthehill: 'King of the Hill', '3check': 'Three-check', atomic: 'Atomic' };
  const head = [
    `[Event "Mat. – ${g.mode === 'bot' ? 'vs computer' : 'local game'}"]`,
    `[Site "Mat. app"]`,
    `[Date "${date}"]`,
    `[White "${white}"]`,
    `[Black "${black}"]`,
    `[Result "${g.result ?? '*'}"]`,
  ];
  if (v !== 'standard') head.push(`[Variant "${variantName[v]}"]`);
  if (g.startFen) head.push(`[SetUp "1"]`, `[FEN "${g.startFen}"]`);
  let body = '';
  const blackFirst = r.fens[0].split(' ')[1] === 'b';
  const n0 = +r.fens[0].split(' ')[5] || 1;
  r.sans.forEach((s, i) => {
    const idx = i + (blackFirst ? 1 : 0);
    const num = n0 + Math.floor(idx / 2);
    if (idx % 2 === 0) body += `${num}. `;
    else if (i === 0) body += `${num}... `;
    body += s + ' ';
  });
  return head.join('\n') + '\n\n' + body + (g.result ?? '*') + '\n';
}

export function History() {
  const L = useL();
  const games = useStore(gamesStore);
  const settings = useStore(settingsStore);
  const [filter, setFilter] = useState<'all' | 'win' | 'loss' | 'draw' | 'open'>('all');
  const [msg, setMsg] = useState('');

  const outcome = (g: SavedGame) => {
    if (!g.result) return 'open';
    if (g.result === '1/2-1/2') return 'draw';
    if (g.mode === 'local') return 'draw';
    return (g.result === '1-0') === (g.playerColor === 'w') ? 'win' : 'loss';
  };
  const list = games.filter((g) => g.moves.length > 0 && (filter === 'all' || outcome(g) === filter));

  async function share(g: SavedGame) {
    const r = await shareText(gameToPgn(g, settings.playerName), 'PGN');
    setMsg(r === 'copied' ? L('PGN zkopírováno do schránky', 'PGN copied to clipboard') : r === 'failed' ? L('Sdílení se nepovedlo', 'Sharing failed') : '');
    setTimeout(() => setMsg(''), 2500);
  }

  async function shareAll() {
    const pgn = list.filter((g) => g.result).map((g) => gameToPgn(g, settings.playerName)).join('\n');
    if (!pgn) return;
    const r = await shareText(pgn, 'PGN');
    setMsg(r === 'copied' ? L('PGN zkopírováno do schránky', 'PGN copied to clipboard') : '');
  }

  return (
    <div className="screen">
      <TopBar title={L('Historie partií', 'Game history')} sub={`${games.length}`} onBack={() => navigate('', true)}
        right={<button className="icon-btn" aria-label="PGN" onClick={shareAll}>⤴</button>} />
      <div className="pad">
        <div className="seg wrap">
          {([['all', L('Vše', 'All')], ['win', L('Výhry', 'Wins')], ['loss', L('Prohry', 'Losses')], ['draw', L('Remízy', 'Draws')], ['open', L('Rozehrané', 'Ongoing')]] as const).map(([k, l]) => (
            <button key={k} className={'seg-btn' + (filter === k ? ' on' : '')} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </div>
      </div>
      {msg && <div className="center small good">{msg}</div>}
      <main className="scroll pad">
        <div className="list">
          {list.length === 0 && <p className="muted">{L('Žádné partie.', 'No games.')}</p>}
          {list.map((g) => {
            const o = outcome(g);
            const bot = g.botId ? botById(g.botId) : null;
            const v = VARIANTS.find((x) => x.id === (g.variant ?? 'standard'))!;
            return (
              <div key={g.id} className="list-item">
                <span className={'res-dot ' + o}>{o === 'win' ? '+' : o === 'loss' ? '−' : o === 'draw' ? '½' : '…'}</span>
                <button className="grow plain" onClick={() => navigate((g.result ? (!g.variant || g.variant === 'standard' ? 'review/' : 'analysis/') : 'game/') + g.id)}>
                  <span className="strong block">{g.mode === 'bot' ? `${L('Ty vs', 'You vs')} ${bot!.name}` : L('2 hráči', '2 players')}</span>
                  <span className="muted small">
                    {new Date(g.updatedAt).toLocaleDateString(L.lang === 'cs' ? 'cs-CZ' : 'en-GB')} · {Math.ceil(g.moves.length / 2)} {L('tahů', 'moves')}
                    {g.variant && g.variant !== 'standard' ? ` · ${v.name[L.lang]}` : ''}
                    {g.review ? ` · ${L('přesnost', 'accuracy')} ${g.review.acc[g.playerColor].toFixed(0)} %` : ''}
                    {g.reason ? ` · ${g.reason}` : ''}
                  </span>
                </button>
                <button className="icon-btn small-ib" aria-label="PGN" onClick={() => share(g)}>⤴</button>
                <button className="icon-btn small-ib" aria-label={L('Smazat', 'Delete')} onClick={() => confirm(L('Smazat partii?', 'Delete this game?')) && deleteGame(g.id)}>🗑</button>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
