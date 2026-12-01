import { BottomNav } from '../components/ui';
import { QUICK_CHAT } from '../online/types';
import { useOnline } from './Home';

// Online část zatím jen jako připravená obrazovka. Logika (účty, přátelé, realtime tahy) přijde v další fázi – viz README.
const DEMO_FRIENDS = [
  { name: 'Kuba', rating: 1512, status: 'online' as const },
  { name: 'Ondra', rating: 1290, status: 've hře' as const },
  { name: 'Terka', rating: 1640, status: 'online' as const },
  { name: 'Marek', rating: 1105, status: 'offline' as const },
];

export function Online() {
  const online = useOnline();
  return (
    <div className="screen">
      <header className="home-head">
        <div className="logo-text">Přátelé</div>
        <div className="status-pill">
          <span className="dot" style={{ background: online ? '#5FBF7A' : '#E0A93B' }} />
          {online ? 'Online' : 'Offline'}
        </div>
      </header>
      <main className="scroll pad stack">
        <div className="card stack">
          <div className="strong">Online hra se připravuje</div>
          <p className="muted small">
            Hra proti kamarádům, seznam přátel, chat a rychlé hlášky přijdou v další verzi. Všechno ostatní už funguje bez internetu.
          </p>
        </div>
        <div className="overline">Ukázka – seznam přátel</div>
        <div className="list">
          {DEMO_FRIENDS.map((f) => (
            <div key={f.name} className="list-item disabled">
              <span className="avatar small-av">
                {f.name[0]}
                <span className={'presence ' + (f.status === 'offline' ? 'off' : f.status === 've hře' ? 'busy' : 'on')} />
              </span>
              <span className="grow">
                <span className="strong">{f.name}</span>
                <span className="muted small block">{f.rating} · {f.status}</span>
              </span>
              <button className="btn btn-small" disabled>Vyzvat</button>
            </div>
          ))}
        </div>
        <div className="overline">Rychlé hlášky během hry</div>
        <div className="chips">
          {QUICK_CHAT.map((q) => (
            <span key={q} className="chip">{q}</span>
          ))}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
