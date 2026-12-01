import { useEffect, useState } from 'react';
import { BottomNav } from '../components/ui';
import { botById } from '../chess/bots';
import { dailyPuzzle } from '../chess/puzzles';
import { gamesStore, statsStore, unfinishedGame, updateSettings, useStore } from '../store/storage';
import { navigate } from '../router';
import { BOARDS, THEMES } from '../theme/themes';
import { useTheme } from '../theme/useTheme';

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

export function Home() {
  const games = useStore(gamesStore);
  const stats = useStore(statsStore);
  const { theme } = useTheme();
  const online = useOnline();
  const cont = unfinishedGame(games);
  const daily = dailyPuzzle();
  const dailyDone = stats.solved.includes(daily.id);

  return (
    <div className="screen">
      <header className="home-head">
        <div className="logo">
          <div className="logo-mark">♞</div>
          <div className="logo-text">Mat.</div>
        </div>
        <div className="status-pill">
          <span className="dot" style={{ background: online ? '#5FBF7A' : '#E0A93B' }} />
          {online ? 'Online' : 'Offline režim'}
        </div>
      </header>

      <main className="scroll pad stack">
        {cont && (
          <div className="card row-between">
            <div>
              <div className="overline">Rozehraná partie</div>
              <div className="strong">
                {cont.mode === 'bot' ? `Ty vs ${botById(cont.botId!).name}` : '2 hráči, 1 mobil'}
              </div>
              <div className="muted small">
                {cont.mode === 'bot' ? `Úroveň ${botById(cont.botId!).level} · ` : ''}tah {Math.floor(cont.moves.length / 2) + 1}
              </div>
            </div>
            <button className="btn" onClick={() => navigate('game/' + cont.id)}>Pokračovat</button>
          </div>
        )}

        <button className="hero" onClick={() => navigate('new/bot')}>
          <span className="hero-g">♚</span>
          <span className="stack-tight">
            <span className="hero-title">Hrát proti počítači</span>
            <span className="hero-sub">Offline · 12 botů od začátečníka po velmistra</span>
          </span>
        </button>

        <div className="tiles">
          <button className="tile" onClick={() => navigate('new/local')}>
            <span className="tile-g">♔♚</span>
            <span className="tile-title">2 hráči, 1 mobil</span>
            <span className="tile-sub">Offline</span>
          </button>
          <button className="tile" onClick={() => navigate('puzzle/' + daily.id)}>
            <span className="tile-g">♞</span>
            <span className="tile-title">Úlohy</span>
            <span className="tile-sub">{dailyDone ? 'Denní úloha ✓' : 'Offline · denní úloha'}</span>
          </button>
          <button className="tile" onClick={() => navigate('analysis')}>
            <span className="tile-g">♝</span>
            <span className="tile-title">Analýza partie</span>
            <span className="tile-sub">Offline · engine v mobilu</span>
          </button>
          <button className="tile" onClick={() => navigate('online')}>
            <span className="tile-g">♛</span>
            <span className="tile-title">Online s kamarády</span>
            <span className="tile-sub">{online ? 'Brzy' : 'Potřebuje internet'}</span>
          </button>
        </div>

        <div className="card stack">
          <div className="row-between">
            <div className="strong">Styl aplikace</div>
            <button className="link" onClick={() => navigate('styles')}>Všechny styly</button>
          </div>
          <div className="swatches">
            {THEMES.map((t) => {
              const b = BOARDS.find((x) => x.id === t.board)!;
              return (
                <button key={t.id} className="swatch-wrap" onClick={() => updateSettings({ themeId: t.id })}>
                  <span
                    className={'swatch' + (t.id === theme.id ? ' on' : '')}
                    style={{ background: `linear-gradient(135deg, ${b.light} 50%, ${b.dark} 50%)` }}
                  />
                  <span className="swatch-name">{t.name}</span>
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
