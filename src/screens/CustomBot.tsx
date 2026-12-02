import { useState } from 'react';
import { TopBar } from '../components/ui';
import { customBotsStore, newId, updateSettings, useStore, type CustomBotData } from '../store/storage';
import { navigate } from '../router';
import { useL } from '../i18n';
import { pickImage } from '../share';

type LineKey = keyof CustomBotData['lines'];

/** Vlastní soupeř/trenér: jméno, fotka, síla a vlastní hlášky. */
export function CustomBotEditor({ id }: { id?: string }) {
  const L = useL();
  const list = useStore(customBotsStore);
  const existing = id ? list.find((b) => b.id === id) : undefined;
  const [b, setB] = useState<CustomBotData>(
    existing ?? {
      id: 'c_' + newId(), name: '', kind: 'star', elo: 1000, avatar: '🙂', desc: '',
      lines: { start: [], capture: [], lost_piece: [], win: [], lose: [], idle: [] },
    },
  );
  const set = (patch: Partial<CustomBotData>) => setB((x) => ({ ...x, ...patch }));
  const setLine = (k: LineKey, v: string) => setB((x) => ({ ...x, lines: { ...x.lines, [k]: v.split('\n').map((l) => l.trim()).filter(Boolean) } }));

  const LINES: [LineKey, string][] = [
    ['start', L('Na začátku', 'At the start')],
    ['capture', L('Když vezme figurku', 'When capturing')],
    ['lost_piece', L('Když přijde o figurku', 'When losing a piece')],
    ['win', L('Když vyhraje', 'When winning')],
    ['lose', L('Když prohraje', 'When losing')],
    ['idle', L('Jen tak', 'Random lines')],
  ];

  function save() {
    if (!b.name.trim()) return;
    customBotsStore.set((l) => [...l.filter((x) => x.id !== b.id), { ...b, name: b.name.trim() }]);
    updateSettings({ lastBotId: b.id });
    navigate('new/bot', true);
  }

  function remove() {
    if (!confirm(L('Smazat soupeře?', 'Delete this opponent?'))) return;
    customBotsStore.set((l) => l.filter((x) => x.id !== b.id));
    updateSettings({ lastBotId: 'honza' });
    navigate('new/bot', true);
  }

  return (
    <div className="screen">
      <TopBar title={existing ? L('Upravit soupeře', 'Edit opponent') : L('Nový soupeř', 'New opponent')} />
      <main className="scroll pad stack">
        <div className="card row gap">
          <button className="photo-pick" onClick={async () => { const p = await pickImage(); if (p) set({ photo: p }); }}>
            {b.photo ? <img src={b.photo} alt="" /> : <span>📷</span>}
          </button>
          <div className="grow stack-tight">
            <input className="input" placeholder={L('Jméno', 'Name')} value={b.name} maxLength={24} onChange={(e) => set({ name: e.target.value })} />
            <input className="input" placeholder={L('Popis', 'Description')} value={b.desc} maxLength={80} onChange={(e) => set({ desc: e.target.value })} />
            {b.photo && <button className="link" onClick={() => set({ photo: undefined })}>{L('Odebrat fotku', 'Remove photo')}</button>}
          </div>
        </div>
        <p className="muted small">{L('Fotku kamaráda dej jen s jeho souhlasem. Zůstane jen v tomhle mobilu.', 'Only use a friend’s photo with their permission. It stays on this phone only.')}</p>
        <div className="card stack">
          <div className="seg">
            <button className={'seg-btn' + (b.kind === 'star' ? ' on' : '')} onClick={() => set({ kind: 'star' })}>{L('Hráč', 'Player')}</button>
            <button className={'seg-btn' + (b.kind === 'coach' ? ' on' : '')} onClick={() => set({ kind: 'coach' })}>{L('Trenér', 'Coach')}</button>
          </div>
          <label className="stack-tight">
            <span className="row-between small"><span>{L('Síla (Elo)', 'Strength (Elo)')}</span><b>{b.elo}</b></span>
            <input type="range" min={200} max={2800} step={50} value={b.elo} onChange={(e) => set({ elo: +e.target.value })} />
          </label>
          {!b.photo && (
            <label className="stack-tight">
              <span className="small">{L('Emoji avatar', 'Emoji avatar')}</span>
              <input className="input" value={b.avatar} maxLength={4} onChange={(e) => set({ avatar: e.target.value })} />
            </label>
          )}
        </div>
        <div className="card stack">
          <div className="card-title">{L('Hlášky (jedna na řádek)', 'Lines (one per row)')}</div>
          {LINES.map(([k, label]) => (
            <label key={k} className="stack-tight">
              <span className="small">{label}</span>
              <textarea className="input" rows={2} defaultValue={b.lines[k].join('\n')} onChange={(e) => setLine(k, e.target.value)} />
            </label>
          ))}
        </div>
      </main>
      <div className="pad row gap">
        {existing && <button className="btn btn-danger" onClick={remove}>{L('Smazat', 'Delete')}</button>}
        <button className="btn btn-primary btn-big grow-btn" disabled={!b.name.trim()} onClick={save}>{L('Uložit', 'Save')}</button>
      </div>
    </div>
  );
}
