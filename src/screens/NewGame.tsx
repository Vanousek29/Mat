import { useState } from 'react';
import { BotAvatar, TopBar, Toggle } from '../components/ui';
import { allBots, botById, botText, type BotKind } from '../chess/bots';
import { startFenFor, VARIANTS, type Variant } from '../chess/rules';
import {
  customBotsStore, newId, saveGame, settingsStore, TIME_CONTROLS, updateSettings, useStore, type Color, type GameMode, type SavedGame,
} from '../store/storage';
import { navigate } from '../router';
import { useL } from '../i18n';

export function NewGame({ mode }: { mode: GameMode }) {
  const L = useL();
  const s = useStore(settingsStore);
  useStore(customBotsStore);
  const bots = allBots();
  const [botId, setBotId] = useState(s.lastBotId);
  const [tab, setTab] = useState<BotKind>(botById(s.lastBotId).kind);
  const [color, setColor] = useState<Color | 'random'>('w');
  const [timeId, setTimeId] = useState(s.lastTime);
  const [variant, setVariant] = useState<Variant>(s.lastVariant ?? 'standard');

  const TABS: { kind: BotKind; label: string; hint: string }[] = [
    { kind: 'bot', label: L('Boti', 'Bots'), hint: L('12 úrovní od začátečníka po engine', '12 levels from beginner to engine') },
    { kind: 'coach', label: L('Trenéři', 'Coaches'), hint: L('Hrají s tebou a hodnotí každý tvůj tah', 'They play you and rate every move') },
    { kind: 'star', label: L('Hráči', 'Players'), hint: L('Osobnosti s vlastním stylem a hláškami', 'Personalities with their own style and lines') },
  ];
  const list = bots.filter((b) => b.kind === tab);
  const selected = botById(botId);

  function start() {
    const tc = TIME_CONTROLS.find((t) => t.id === timeId) ?? TIME_CONTROLS[0];
    const playerColor: Color = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
    const g: SavedGame = {
      id: newId(), mode, variant, botId: mode === 'bot' ? botId : undefined, playerColor: mode === 'bot' ? playerColor : 'w',
      startFen: variant === 'standard' ? undefined : startFenFor(variant),
      moves: [], timeId, clock: tc.minutes ? { w: tc.minutes * 60000, b: tc.minutes * 60000 } : null,
      createdAt: Date.now(), updatedAt: Date.now(),
    };
    updateSettings({ lastBotId: botId, lastTime: timeId, lastVariant: variant });
    saveGame(g);
    navigate('game/' + g.id, true);
  }

  return (
    <div className="screen">
      <TopBar title={mode === 'bot' ? L('Proti počítači', 'vs Computer') : L('2 hráči, 1 mobil', '2 players, 1 phone')} sub="Offline" />
      <div className="scroll pad stack">
        {mode === 'bot' && (
          <section className="card stack">
            <div className="seg">
              {TABS.map((t) => (
                <button
                  key={t.kind}
                  className={'seg-btn' + (tab === t.kind ? ' on' : '')}
                  onClick={() => {
                    setTab(t.kind);
                    if (botById(botId).kind !== t.kind) setBotId(bots.find((b) => b.kind === t.kind)!.id);
                  }}
                >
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
              {tab !== 'bot' && (
                <button className="bot add" onClick={() => navigate('custombot')}>
                  <span className="bot-av">＋</span>
                  <span className="bot-name">{L('Vlastní', 'Custom')}</span>
                  <span className="bot-elo">{L('s fotkou', 'with photo')}</span>
                </button>
              )}
            </div>
            <div className="bot-detail">
              <span className={'bot-av' + (selected.photo ? ' photo' : '')}>
                <BotAvatar bot={selected} />
              </span>
              <span className="grow">
                <span className="strong block">{selected.name} · {selected.elo}</span>
                <span className="muted small">{botText(selected).desc}</span>
              </span>
              {selected.custom && (
                <button className="btn btn-small" onClick={() => navigate('custombot/' + selected.id)}>{L('Upravit', 'Edit')}</button>
              )}
            </div>
          </section>
        )}

        <section className="card stack">
          <div className="card-title">{L('Varianta', 'Variant')}</div>
          <div className="seg wrap">
            {VARIANTS.map((v) => (
              <button key={v.id} className={'seg-btn' + (variant === v.id ? ' on' : '')} onClick={() => setVariant(v.id)}>{v.name[L.lang]}</button>
            ))}
          </div>
          <p className="muted small">{VARIANTS.find((v) => v.id === variant)!.desc[L.lang]}</p>
        </section>

        {mode === 'bot' && (
          <section className="card stack">
            <div className="card-title">{L('Hraješ za', 'You play')}</div>
            <div className="seg">
              {([['w', L('Bílé', 'White')], ['random', L('Náhodně', 'Random')], ['b', L('Černé', 'Black')]] as const).map(([v, l]) => (
                <button key={v} className={'seg-btn' + (color === v ? ' on' : '')} onClick={() => setColor(v)}>{l}</button>
              ))}
            </div>
          </section>
        )}

        <section className="card stack">
          <div className="card-title">{L('Čas', 'Time')}</div>
          <div className="seg wrap">
            {TIME_CONTROLS.map((t) => (
              <button key={t.id} className={'seg-btn' + (timeId === t.id ? ' on' : '')} onClick={() => setTimeId(t.id)}>{t.id === 'none' ? L('Bez času', 'No clock') : t.label}</button>
            ))}
          </div>
        </section>

        {mode === 'local' && (
          <section className="card">
            <Toggle label={L('Otáčet šachovnici po každém tahu', 'Flip board after every move')} value={s.autoFlip} onChange={(v) => updateSettings({ autoFlip: v })} />
          </section>
        )}
      </div>
      <div className="pad">
        <button className="btn btn-primary btn-big" onClick={start}>
          {mode === 'bot' && selected.kind === 'coach' ? `${L('Trénovat s', 'Train with')}: ${selected.name}` : L('Hrát', 'Play')}
        </button>
      </div>
    </div>
  );
}
