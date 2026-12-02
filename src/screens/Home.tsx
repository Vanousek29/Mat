import { useEffect, useState } from 'react';
import { BottomNav } from '../components/ui';
import { botById, CAMPAIGN } from '../chess/bots';
import { dailyPuzzle } from '../chess/puzzles';
import { gamesStore, statsStore, unfinishedGame, updateSettings, useStore } from '../store/storage';
import { navigate } from '../router';
import { BOARDS, THEMES } from '../theme/themes';
import { useTheme } from '../theme/useTheme';
import { useL } from '../i18n';
import { isThemeUnlocked } from '../achievements';
import { checkUpdate, type UpdateInfo } from '../update';

export function useOnline() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => {
    const a = () => setOn(true);
    const b = () => setOn(false);
    window.addEventListener('online', a);
    window.addEventListener('offline', b);
    return () => {
      window.removeEventListener('online', a);
      window.removeEventListener('offline', b);
    };
  }, []);
  return on;
}

let updateChecked: Promise<UpdateInfo | null> | null = null;

export function Home() {
  const L = useL();
  const games = useStore(gamesStore);
  const stats = useStore(statsStore);
  const { theme } = useTheme();
  const online = useOnline();
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const cont = unfinishedGame(games);
  const daily = dailyPuzzle();
  const dailyDone = stats.solved.includes(daily.id);
  const nextCampaign = CAMPAIGN[stats.campaign];

  useEffect(() => {
    if (!updateChecked) updateChecked = checkUpdate();
    updateChecked.then(setUpdate);
  }, []);

  return (
    <div className="screen">
      <header className="home-head">
        <div className="logo">
          <div className="logo-mark">♞</div>
          <div className="logo-text">Mat.</div>
        </div>
        <div className="row gap-s">
          <div className="status-pill" title="Elo">♟ {stats.elo}</div>
          <div className="status-pill">
            <span className="dot" style={{ background: online ? '#5FBF7A' : '#E0A93B' }} />
            {online ? 'Online' : 'Offline'}
          </div>
        </div>
      </header>

      <main className="scroll pad stack">
        {update && (
          <a className="card row-between update" href={update.apk ?? update.url} target="_blank" rel="noreferrer">
            <span>
              <span className="overline block">{L('Nová verze', 'New version')}</span>
              <span className="strong">Mat. v{update.version}</span>
            </span>
            <span className="btn btn-small btn-primary">{L('Stáhnout', 'Download')}</span>
          </a>
        )}

        {cont && (
          <div className="card row-between">
            <div>
              <div className="overline">{L('Rozehraná partie', 'Game in progress')}</div>
              <div className="strong">
                {cont.mode === 'bot' ? `${L('Ty vs', 'You vs')} ${botById(cont.botId!).name}` : L('2 hráči, 1 mobil', '2 players, 1 phone')}
              </div>
              <div className="muted small">
                {L('tah', 'move')} {Math.floor(cont.moves.length / 2) + 1}
              </div>
            </div>
            <button className="btn" onClick={() => navigate('game/' + cont.id)}>{L('Pokračovat', 'Continue')}</button>
          </div>
        )}

        <button className="hero" onClick={() => navigate('new/bot')}>
          <span className="hero-g">♚</span>
          <span className="stack-tight">
            <span className="hero-title">{L('Hrát proti počítači', 'Play the computer')}</span>
            <span className="hero-sub">{L('Offline · boti, trenéři, hráči, varianty', 'Offline · bots, coaches, players, variants')}</span>
          </span>
        </button>

        <div className="tiles">
          <button className="tile" onClick={() => navigate('campaign')}>
            <span className="tile-g">🗺️</span>
            <span className="tile-title">{L('Kampaň', 'Campaign')}</span>
            <span className="tile-sub">
              {nextCampaign ? `${stats.campaign + 1}/${CAMPAIGN.length} · ${botById(nextCampaign).name}` : L('Dokončeno 👑', 'Completed 👑')}
            </span>
          </button>
          <button className="tile" onClick={() => navigate('puzzle/' + daily.id)}>
            <span className="tile-g">★</span>
            <span className="tile-title">{L('Denní úloha', 'Daily puzzle')}</span>
            <span className="tile-sub">{dailyDone ? L('Vyřešeno ✓', 'Solved ✓') : `🔥 ${stats.streak.count}`}</span>
          </button>
          <button className="tile" onClick={() => navigate('new/local')}>
            <span className="tile-g">♔♚</span>
            <span className="tile-title">{L('2 hráči, 1 mobil', '2 players, 1 phone')}</span>
            <span className="tile-sub">Offline</span>
          </button>
          <button className="tile" onClick={() => navigate('analysis')}>
            <span className="tile-g">♝</span>
            <span className="tile-title">{L('Analýza', 'Analysis')}</span>
            <span className="tile-sub">{L('Engine v mobilu', 'On-device engine')}</span>
          </button>
          <button className="tile" onClick={() => navigate('editor')}>
            <span className="tile-g">✎</span>
            <span className="tile-title">{L('Z pozice', 'From position')}</span>
            <span className="tile-sub">{L('Postav si šachovnici', 'Set up a board')}</span>
          </button>
          <button className="tile" onClick={() => navigate('history')}>
            <span className="tile-g">📜</span>
            <span className="tile-title">{L('Historie', 'History')}</span>
            <span className="tile-sub">{games.length} {L('partií', 'games')}</span>
          </button>
          <button className="tile" onClick={() => navigate('online')}>
            <span className="tile-g">♛</span>
            <span className="tile-title">{L('Online s kamarády', 'Online with friends')}</span>
            <span className="tile-sub">{L('Brzy', 'Soon')}</span>
          </button>
          <button className="tile" onClick={() => navigate('rush')}>
            <span className="tile-g">⏱️</span>
            <span className="tile-title">Puzzle Rush</span>
            <span className="tile-sub">{L('Rekord', 'Best')}: {stats.rushBest}</span>
          </button>
        </div>

        <div className="card stack">
          <div className="row-between">
            <div className="strong">{L('Styl aplikace', 'App style')}</div>
            <button className="link" onClick={() => navigate('styles')}>{L('Všechny styly', 'All styles')}</button>
          </div>
          <div className="swatches">
            {THEMES.filter((t) => isThemeUnlocked(t, stats)).slice(0, 6).map((t) => {
              const b = BOARDS.find((x) => x.id === t.board)!;
              return (
                <button key={t.id} className="swatch-wrap" onClick={() => updateSettings({ themeId: t.id, boardId: null, piecesId: null })}>
                  <span
                    className={'swatch' + (t.id === theme.id ? ' on' : '')}
                    style={{ background: `linear-gradient(135deg, ${b.light} 50%, ${b.dark} 50%)` }}
                  />
                  <span className="swatch-name">{t.name[L.lang]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
