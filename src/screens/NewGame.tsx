import { useState } from 'react';
import { TopBar, Toggle } from '../components/ui';
import { BOTS } from '../chess/bots';
import {
  newId, saveGame, settingsStore, TIME_CONTROLS, updateSettings, useStore, type Color, type GameMode, type SavedGame,
} from '../store/storage';
import { navigate } from '../router';

export function NewGame({ mode }: { mode: GameMode }) {
  const s = useStore(settingsStore);
  const [botId, setBotId] = useState(s.lastBotId);
  const [color, setColor] = useState<Color | 'random'>('w');
  const [timeId, setTimeId] = useState(s.lastTime);

  function start() {
    const tc = TIME_CONTROLS.find((t) => t.id === timeId) ?? TIME_CONTROLS[0];
    const playerColor: Color = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
    const g: SavedGame = {
      id: newId(), mode, botId: mode === 'bot' ? botId : undefined, playerColor: mode === 'bot' ? playerColor : 'w',
      moves: [], timeId, clock: tc.minutes ? { w: tc.minutes * 60000, b: tc.minutes * 60000 } : null,
      createdAt: Date.now(), updatedAt: Date.now(),
    };
    updateSettings({ lastBotId: botId, lastTime: timeId });
    saveGame(g);
    navigate('game/' + g.id, true);
  }

  return (
    <div className="screen">
      <TopBar title={mode === 'bot' ? 'Proti počítači' : '2 hráči, 1 mobil'} sub="Offline" />
      <div className="scroll pad stack">
        {mode === 'bot' && (
          <section className="card stack">
            <div className="card-title">Vyber soupeře</div>
            <div className="bot-grid">
              {BOTS.map((b) => (
                <button key={b.id} className={'bot' + (b.id === botId ? ' on' : '')} onClick={() => setBotId(b.id)}>
                  <span className="bot-av">{b.avatar}</span>
                  <span className="bot-name">{b.name}</span>
                  <span className="bot-elo">{b.elo}</span>
                </button>
              ))}
            </div>
            <p className="muted small">{BOTS.find((b) => b.id === botId)?.desc}</p>
          </section>
        )}

        {mode === 'bot' && (
          <section className="card stack">
            <div className="card-title">Hraješ za</div>
            <div className="seg">
              {([['w', 'Bílé'], ['random', 'Náhodně'], ['b', 'Černé']] as const).map(([v, l]) => (
                <button key={v} className={'seg-btn' + (color === v ? ' on' : '')} onClick={() => setColor(v)}>{l}</button>
              ))}
            </div>
          </section>
        )}

        <section className="card stack">
          <div className="card-title">Čas</div>
          <div className="seg wrap">
            {TIME_CONTROLS.map((t) => (
              <button key={t.id} className={'seg-btn' + (timeId === t.id ? ' on' : '')} onClick={() => setTimeId(t.id)}>{t.label}</button>
            ))}
          </div>
        </section>

        {mode === 'local' && (
          <section className="card">
            <Toggle label="Otáčet šachovnici po každém tahu" value={s.autoFlip} onChange={(v) => updateSettings({ autoFlip: v })} />
          </section>
        )}
      </div>
      <div className="pad">
        <button className="btn btn-primary btn-big" onClick={start}>Hrát</button>
      </div>
    </div>
  );
}
