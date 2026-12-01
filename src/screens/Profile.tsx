import { BottomNav, Toggle } from '../components/ui';
import { PUZZLES } from '../chess/puzzles';
import { gamesStore, settingsStore, statsStore, updateSettings, useStore } from '../store/storage';

export function Profile() {
  const s = useStore(settingsStore);
  const stats = useStore(statsStore);
  const games = useStore(gamesStore);

  return (
    <div className="screen">
      <header className="home-head">
        <div className="logo-text">Profil</div>
      </header>
      <main className="scroll pad stack">
        <div className="card row gap">
          <div className="avatar big-av">{s.playerName[0]?.toUpperCase() ?? '?'}</div>
          <label className="grow stack-tight">
            <span className="overline">Jméno</span>
            <input className="input" value={s.playerName} maxLength={20} onChange={(e) => updateSettings({ playerName: e.target.value || 'Hráč' })} />
          </label>
        </div>

        <div className="stats">
          <div className="stat"><b>{stats.wins}</b><span>Výhry</span></div>
          <div className="stat"><b>{stats.draws}</b><span>Remízy</span></div>
          <div className="stat"><b>{stats.losses}</b><span>Prohry</span></div>
          <div className="stat"><b>{stats.solved.length}/{PUZZLES.length}</b><span>Úlohy</span></div>
        </div>

        <div className="card stack">
          <div className="card-title">Hra</div>
          <Toggle label="Ukazovat možné tahy" value={s.showLegal} onChange={(v) => updateSettings({ showLegal: v })} />
          <Toggle label="Hodnocení pozice během hry" value={s.showEval} onChange={(v) => updateSettings({ showEval: v })} />
          <Toggle label="2 hráči: otáčet šachovnici" value={s.autoFlip} onChange={(v) => updateSettings({ autoFlip: v })} />
        </div>

        <div className="card stack">
          <div className="card-title">Data</div>
          <p className="muted small">Uložených partií: {games.length}. Vše je uložené jen v tomhle zařízení.</p>
          <button
            className="btn btn-danger"
            onClick={() => {
              if (confirm('Smazat všechny partie a statistiky?')) {
                gamesStore.set([]);
                statsStore.set({ wins: 0, losses: 0, draws: 0, solved: [], streak: { lastDay: '', count: 0 } });
              }
            }}
          >
            Smazat partie a statistiky
          </button>
        </div>
        <p className="muted small center">Mat. v0.2 · engine Stockfish 19 (lite)</p>
      </main>
      <BottomNav />
    </div>
  );
}
