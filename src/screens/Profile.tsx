import { useState } from 'react';
import { Sparkline, Toggle, BottomNav } from '../components/ui';
import { PUZZLES } from '../chess/puzzles';
import {
  DEFAULT_STATS, exportAll, gamesStore, importAll, settingsStore, statsStore, updateSettings, useStore,
} from '../store/storage';
import { useL } from '../i18n';
import { ACHIEVEMENTS } from '../achievements';
import { pickFile, saveFile } from '../share';
import { APP_VERSION, checkUpdate } from '../update';
import { navigate } from '../router';

export function Profile() {
  const L = useL();
  const s = useStore(settingsStore);
  const stats = useStore(statsStore);
  const games = useStore(gamesStore);
  const [msg, setMsg] = useState('');
  const [tab, setTab] = useState<'stats' | 'badges' | 'settings'>('stats');

  const pct = (w: { win: number; draw: number; loss: number }) => {
    const n = w.win + w.draw + w.loss;
    return n ? Math.round(((w.win + w.draw / 2) / n) * 100) : 0;
  };
  const topOpenings = Object.entries(stats.openings).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const m = stats.mistakes;

  async function doExport() {
    const ok = await saveFile(`mat-zaloha-${new Date().toISOString().slice(0, 10)}.json`, exportAll());
    setMsg(ok ? L('Záloha uložena', 'Backup saved') : L('Zálohu se nepodařilo uložit', 'Could not save backup'));
  }
  async function doImport() {
    const txt = await pickFile();
    if (!txt) return;
    if (importAll(txt)) {
      setMsg(L('Obnoveno, načítám…', 'Restored, reloading…'));
      setTimeout(() => location.reload(), 600);
    } else setMsg(L('Tohle není záloha z Mat.', 'This is not a Mat. backup'));
  }
  async function doCheck() {
    setMsg(L('Kontroluju…', 'Checking…'));
    const u = await checkUpdate();
    setMsg(u ? `${L('Nová verze', 'New version')} v${u.version} – ${L('viz Domů', 'see Home')}` : L('Máš nejnovější verzi (nebo není internet).', 'You are up to date (or offline).'));
  }

  return (
    <div className="screen">
      <header className="home-head">
        <div className="logo-text">{L('Profil', 'Profile')}</div>
        <div className="status-pill">Elo {stats.elo}</div>
      </header>
      <div className="pad">
        <div className="seg">
          <button className={'seg-btn' + (tab === 'stats' ? ' on' : '')} onClick={() => setTab('stats')}>{L('Statistiky', 'Stats')}</button>
          <button className={'seg-btn' + (tab === 'badges' ? ' on' : '')} onClick={() => setTab('badges')}>{L('Odznaky', 'Badges')} {stats.achievements.length}</button>
          <button className={'seg-btn' + (tab === 'settings' ? ' on' : '')} onClick={() => setTab('settings')}>{L('Nastavení', 'Settings')}</button>
        </div>
      </div>
      {msg && <div className="center small good">{msg}</div>}
      <main className="scroll pad stack">
        {tab === 'stats' && (
          <>
            <div className="card row gap">
              <div className="avatar big-av">{s.playerName[0]?.toUpperCase() ?? '?'}</div>
              <label className="grow stack-tight">
                <span className="overline">{L('Jméno', 'Name')}</span>
                <input className="input" value={s.playerName} maxLength={20} onChange={(e) => updateSettings({ playerName: e.target.value || 'Hráč' })} />
              </label>
            </div>
            <div className="card">
              <div className="row-between">
                <span className="overline">{L('Elo proti botům', 'Elo vs bots')}</span>
                <span className="strong">{stats.elo}</span>
              </div>
              <Sparkline values={stats.eloHistory} />
            </div>
            <div className="stats">
              <div className="stat"><b>{stats.wins}</b><span>{L('Výhry', 'Wins')}</span></div>
              <div className="stat"><b>{stats.draws}</b><span>{L('Remízy', 'Draws')}</span></div>
              <div className="stat"><b>{stats.losses}</b><span>{L('Prohry', 'Losses')}</span></div>
              <div className="stat"><b>{stats.solved.length}</b><span>{L('Úlohy', 'Puzzles')}</span></div>
            </div>
            <div className="card stack">
              <div className="card-title">{L('Podle barvy', 'By colour')}</div>
              {(['w', 'b'] as const).map((c) => {
                const w = stats.byColor[c];
                return (
                  <div key={c} className="row-between">
                    <span>{c === 'w' ? L('♔ Bílými', '♔ White') : L('♚ Černými', '♚ Black')}</span>
                    <span className="muted small">+{w.win} ={w.draw} −{w.loss}</span>
                    <span className="strong">{pct(w)} %</span>
                  </div>
                );
              })}
            </div>
            <div className="card stack">
              <div className="card-title">{L('Nejhranější zahájení', 'Most played openings')}</div>
              {topOpenings.length ? topOpenings.map(([n, c]) => (
                <div key={n} className="row-between"><span className="small">{n}</span><span className="muted small">{c}×</span></div>
              )) : <p className="muted small">{L('Zatím nic – dohraj pár partií.', 'Nothing yet – finish a few games.')}</p>}
            </div>
            <div className="card stack">
              <div className="card-title">{L('Chyby (z rozborů partií)', 'Mistakes (from game reviews)')}</div>
              {m.reviewed ? (
                <>
                  <div className="row-between"><span><span style={{ color: '#E0C23B' }}>?!</span> {L('Nepřesnosti', 'Inaccuracies')}</span><span>{(m.inaccuracy / m.reviewed).toFixed(1)} / {L('partie', 'game')}</span></div>
                  <div className="row-between"><span><span style={{ color: '#E0893B' }}>?</span> {L('Chyby', 'Mistakes')}</span><span>{(m.mistake / m.reviewed).toFixed(1)} / {L('partie', 'game')}</span></div>
                  <div className="row-between"><span><span style={{ color: '#E0524A' }}>??</span> {L('Hrubé chyby', 'Blunders')}</span><span>{(m.blunder / m.reviewed).toFixed(1)} / {L('partie', 'game')}</span></div>
                  <p className="muted small">{L('Z', 'From')} {m.reviewed} {L('rozebraných partií.', 'reviewed games.')}</p>
                </>
              ) : <p className="muted small">{L('Po partii klikni na „Rozbor partie“.', 'After a game tap "Game review".')}</p>}
            </div>
            <div className="stats">
              <div className="stat"><b>{stats.puzzleRating}</b><span>{L('Úlohy', 'Puzzles')}</span></div>
              <div className="stat"><b>{stats.rushBest}</b><span>Rush</span></div>
              <div className="stat"><b>{stats.streak.count}</b><span>🔥</span></div>
              <div className="stat"><b>{stats.solved.length}/{PUZZLES.length}</b><span>{L('Vyřešeno', 'Solved')}</span></div>
            </div>
            <button className="btn" onClick={() => navigate('history')}>📜 {L('Historie partií', 'Game history')} ({games.length})</button>
          </>
        )}

        {tab === 'badges' && (
          <div className="badges">
            {ACHIEVEMENTS.map((a) => {
              const got = stats.achievements.includes(a.id);
              return (
                <div key={a.id} className={'badge' + (got ? ' got' : '')}>
                  <span className="badge-ic">{got ? a.icon : '🔒'}</span>
                  <span className="strong small">{a.name[L.lang]}</span>
                  <span className="muted tiny">{a.desc[L.lang]}</span>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'settings' && (
          <>
            <div className="card stack">
              <div className="card-title">{L('Jazyk', 'Language')}</div>
              <div className="seg">
                <button className={'seg-btn' + (s.lang === 'cs' ? ' on' : '')} onClick={() => updateSettings({ lang: 'cs' })}>🇨🇿 Čeština</button>
                <button className={'seg-btn' + (s.lang === 'en' ? ' on' : '')} onClick={() => updateSettings({ lang: 'en' })}>🇬🇧 English</button>
              </div>
            </div>
            <div className="card stack">
              <div className="card-title">{L('Hra', 'Game')}</div>
              <Toggle label={L('Zvuky', 'Sounds')} value={s.sound} onChange={(v) => updateSettings({ sound: v })} />
              <Toggle label={L('Vibrace', 'Vibration')} value={s.haptics} onChange={(v) => updateSettings({ haptics: v })} />
              <Toggle label={L('Animace tahů', 'Move animations')} value={s.animate} onChange={(v) => updateSettings({ animate: v })} />
              <Toggle label={L('Premove (tah dopředu)', 'Premoves')} value={s.premove} onChange={(v) => updateSettings({ premove: v })} />
              <Toggle label={L('Ukazovat možné tahy', 'Show legal moves')} value={s.showLegal} onChange={(v) => updateSettings({ showLegal: v })} />
              <Toggle label={L('Hodnocení pozice během hry', 'Show evaluation while playing')} value={s.showEval} onChange={(v) => updateSettings({ showEval: v })} />
              <Toggle label={L('2 hráči: otáčet šachovnici', '2 players: flip board')} value={s.autoFlip} onChange={(v) => updateSettings({ autoFlip: v })} />
            </div>
            <div className="card stack">
              <div className="card-title">{L('Engine v analýze', 'Analysis engine')}</div>
              <label className="stack-tight">
                <span className="row-between small"><span>{L('Hloubka', 'Depth')}</span><b>{s.engineDepth}</b></span>
                <input type="range" min={10} max={24} value={s.engineDepth} onChange={(e) => updateSettings({ engineDepth: +e.target.value })} />
              </label>
              <span className="row-between small"><span>{L('Počet variant', 'Lines')}</span></span>
              <div className="seg">
                {[1, 2, 3].map((n) => (
                  <button key={n} className={'seg-btn' + (s.engineLines === n ? ' on' : '')} onClick={() => updateSettings({ engineLines: n })}>{n}</button>
                ))}
              </div>
              <p className="muted small">{L('Větší hloubka = přesnější, ale pomalejší a víc baterie.', 'Higher depth = more accurate but slower and more battery.')}</p>
            </div>
            <div className="card stack">
              <div className="card-title">{L('Data', 'Data')}</div>
              <p className="muted small">{L('Všechno je uložené jen v tomhle zařízení. Zálohu si můžeš uložit do souboru.', 'Everything is stored on this device only. You can save a backup file.')}</p>
              <div className="row gap">
                <button className="btn grow-btn" onClick={doExport}>{L('Zálohovat', 'Back up')}</button>
                <button className="btn grow-btn" onClick={doImport}>{L('Obnovit', 'Restore')}</button>
              </div>
              <button
                className="btn btn-danger"
                onClick={() => {
                  if (confirm(L('Smazat všechny partie a statistiky?', 'Delete all games and stats?'))) {
                    gamesStore.set([]);
                    statsStore.set(DEFAULT_STATS);
                  }
                }}
              >
                {L('Smazat partie a statistiky', 'Delete games and stats')}
              </button>
            </div>
            <div className="card stack">
              <div className="card-title">{L('Aplikace', 'App')}</div>
              <Toggle label={L('Hlídat nové verze', 'Check for updates')} value={s.checkUpdates} onChange={(v) => updateSettings({ checkUpdates: v })} />
              <button className="btn" onClick={doCheck}>{L('Zkontrolovat aktualizaci', 'Check for update')}</button>
              <Toggle label={L('Odemknout všechny styly (bez výzev)', 'Unlock all styles (skip challenges)')} value={s.unlockAll} onChange={(v) => updateSettings({ unlockAll: v })} />
            </div>
            <p className="muted small center">Mat. v{APP_VERSION} · Stockfish 19 lite · {L('úlohy a zahájení', 'puzzles & openings')}: Lichess (CC0)</p>
          </>
        )}
      </main>
      <BottomNav />
    </div>
  );
}
