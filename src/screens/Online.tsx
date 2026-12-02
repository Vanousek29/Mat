import { TopBar } from '../components/ui';
import { QUICK_CHAT } from '../chess/bots';
import { useOnline } from './Home';
import { useL } from '../i18n';

// Online část zatím jen jako připravená obrazovka. Logika (účty, přátelé, realtime tahy) přijde v další fázi – viz README.
const DEMO_FRIENDS = [
  { name: 'Kuba', rating: 1512, status: 'on' as const },
  { name: 'Ondra', rating: 1290, status: 'busy' as const },
  { name: 'Terka', rating: 1640, status: 'on' as const },
  { name: 'Marek', rating: 1105, status: 'off' as const },
];

export function Online() {
  const L = useL();
  const online = useOnline();
  const st = { on: L('online', 'online'), busy: L('ve hře', 'in a game'), off: L('offline', 'offline') };
  return (
    <div className="screen">
      <TopBar title={L('Přátelé', 'Friends')} sub={online ? 'Online' : 'Offline'} />
      <main className="scroll pad stack">
        <div className="card stack">
          <div className="strong">{L('Online hra se připravuje', 'Online play is coming')}</div>
          <p className="muted small">
            {L('Hra proti kamarádům, seznam přátel, chat a rychlé hlášky přijdou v další verzi. Všechno ostatní už funguje bez internetu.', 'Playing friends, a friends list, chat and quick messages are coming in a later version. Everything else already works offline.')}
          </p>
        </div>
        <div className="overline">{L('Ukázka – seznam přátel', 'Preview – friends list')}</div>
        <div className="list">
          {DEMO_FRIENDS.map((f) => (
            <div key={f.name} className="list-item disabled">
              <span className="avatar small-av">
                {f.name[0]}
                <span className={'presence ' + f.status} />
              </span>
              <span className="grow">
                <span className="strong">{f.name}</span>
                <span className="muted small block">{f.rating} · {st[f.status]}</span>
              </span>
              <button className="btn btn-small" disabled>{L('Vyzvat', 'Challenge')}</button>
            </div>
          ))}
        </div>
        <div className="overline">{L('Rychlé hlášky během hry', 'Quick messages')}</div>
        <div className="chips">
          {QUICK_CHAT.map((q) => (
            <span key={q.en} className="chip">{q[L.lang]}</span>
          ))}
        </div>
      </main>
    </div>
  );
}
