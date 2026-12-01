import { useState } from 'react';
import { BotAvatar, TopBar, Toggle } from '../components/ui';
import { BOTS, botById, type BotKind } from '../chess/bots';
import {
  newId, saveGame, settingsStore, TIME_CONTROLS, updateSettings, useStore, type Color, type GameMode, type SavedGame,
} from '../store/storage';
import { navigate } from '../router';

const TABS: { kind: BotKind; label: string; hint: string }[] = [
  { kind: 'bot', label: 'Boti', hint: '12 úrovní od začátečníka po engine' },
  { kind: 'coach', label: 'Trenéři', hint: 'Hrají s tebou a hodnotí každý tvůj tah' },
  { kind: 'star', label: 'Hráči', hint: 'Osobnosti s vlastním stylem a hláškami' },
];

export function NewGame({ mode }: { mode: GameMode }) {
  const s = useStore(settingsStore);
  const [botId, setBotId] = useState(s.lastBotId);
  const [tab, setTab] = useState<BotKind>(botById(s.lastBotId).kind);
  const [color, setColor] = useState<Color | 'random'>('w');
  const [timeId, setTimeId] = useState(s.lastTime);

  const list = BOTS.filter((b) => b.kind === tab);
  const selected = botById(botId);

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
            <div className="seg">
              {TABS.map((t) => (
                <button key={t.kind} className={'seg-btn' + (tab === t.kind ? ' on' : '')} onClick={() => {
                  setTab(t.kind);
                  if (botById(botId).kind !== t.kind) setBotId(BOTS.find((b) => b.kind === t.kind)!.id);
                }}>
                  {t.label}
                </button>
              ))}
            </div>
            <p className="muted small">{TABS.find((t) => t.kind === tab)!.hint}</p>
            <div className={tab === 'bot' ? 'bot-grid' : 'bot-grid wide'}>
              {list.map((b) => (
                <button key={b.id} className={'bot' + (b.id === botId ? ' on' : '')} onClick={() => setBotId(b.id)}>
                  <span className={'bot-av' + (b.photo ? ' photo' : '')}>
                    <BotAvatar bot={b} />
                  </span>
                  <span className="bot-name">{b.name}</span>
                  <span className="bot-elo">{b.elo}</span>
                </button>
              ))}
            </div>
            <div className="bot-detail">
              <span className={'bot-av' + (selected.photo ? ' photo' : '')}>
                <BotAvatar bot={selected} />
              </span>
              <span>
                <span className="strong block">{selected.name} · {selected.elo}</span>
                <span className="muted small">{selected.desc}</span>
              </span>
            </div>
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
        <button className="btn btn-primary btn-big" onClick={start}>
          {mode === 'bot' && selected.kind === 'coach' ? `Trénovat s: ${selected.name}` : 'Hrát'}
        </button>
      </div>
    </div>
  );
}
