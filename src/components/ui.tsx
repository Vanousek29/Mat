import { useEffect, useState, type ReactNode } from 'react';
import { back, navigate, useRoute } from '../router';
import { formatScore, type Score } from '../chess/engine';
import { nota } from '../chess/helpers';
import { Piece } from './Piece';
import { useTheme } from '../theme/useTheme';
import type { PieceType } from '../theme/pieces';
import type { Bot } from '../chess/bots';
import { useL } from '../i18n';
import { onAchievement, type Achievement } from '../achievements';

export function TopBar({ title, sub, right, onBack }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; onBack?: () => void }) {
  const L = useL();
  return (
    <header className="topbar">
      <button className="icon-btn" aria-label={L('Zpět', 'Back')} onClick={onBack ?? (() => back())}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </button>
      <div className="topbar-title">
        <div className="title">{title}</div>
        {sub && <div className="sub">{sub}</div>}
      </div>
      <div className="topbar-right">{right ?? <span style={{ width: 44 }} />}</div>
    </header>
  );
}

export function BottomNav() {
  const [route = ''] = useRoute();
  const L = useL();
  const NAV = [
    { path: '', g: '♟', label: L('Hrát', 'Play') },
    { path: 'puzzles', g: '♞', label: L('Úlohy', 'Puzzles') },
    { path: 'learn', g: '🎓', label: L('Učit se', 'Learn') },
    { path: 'styles', g: '♝', label: L('Styly', 'Styles') },
    { path: 'profile', g: '♚', label: L('Profil', 'Profile') },
  ];
  return (
    <nav className="bottomnav">
      {NAV.map((n) => (
        <button key={n.path} className={'nav-item' + (route === n.path ? ' on' : '')} onClick={() => navigate(n.path, true)}>
          <span className="nav-g">{n.g}</span>
          {n.label}
        </button>
      ))}
    </nav>
  );
}

export function PlayerRow({ name, rating, avatar, clock, active, captured, capColor = 'b', diff, status, extra }: {
  name: string;
  rating?: number | string;
  avatar: ReactNode;
  clock?: string | null;
  active?: boolean;
  captured?: string[];
  /** barva sebraných figurek */
  capColor?: 'w' | 'b';
  diff?: number;
  status?: string;
  extra?: ReactNode;
}) {
  const { pieces } = useTheme();
  return (
    <div className="player">
      <div className="player-l">
        <div className="avatar">{avatar}</div>
        <div>
          <div className="player-name">
            {name} {rating !== undefined && <span className="muted">({rating})</span>} {extra}
          </div>
          <div className="captured">
            {status && <span className="muted small">{status}</span>}
            {captured?.map((t, i) => (
              <Piece key={i} set={pieces} type={t as PieceType} color={capColor} className="cap-piece" />
            ))}
            {!!diff && diff > 0 && <span className="muted small">+{diff}</span>}
          </div>
        </div>
      </div>
      {clock && <div className={'clock' + (active ? ' active' : '')}>{clock}</div>}
    </div>
  );
}

export function MoveList({ san, current, onPick, icons }: { san: string[]; current?: number; onPick?: (i: number) => void; icons?: (ReactNode | null)[] }) {
  const L = useL();
  const rows: { n: number; w?: [string, number]; b?: [string, number] }[] = [];
  san.forEach((m, i) => {
    if (i % 2 === 0) rows.push({ n: i / 2 + 1, w: [m, i] });
    else rows[rows.length - 1].b = [m, i];
  });
  const cur = current ?? san.length - 1;
  return (
    <div
      className="movelist"
      ref={(el) => {
        const on = el?.querySelector('.move.on') as HTMLElement | null;
        if (el && on) el.scrollTo({ left: on.offsetLeft - el.clientWidth / 2 });
        else el?.scrollTo({ left: el.scrollWidth });
      }}
    >
      {rows.length === 0 && <span className="muted">{L('Zatím žádné tahy', 'No moves yet')}</span>}
      {rows.map((r) => (
        <span key={r.n} className="move-pair">
          <span className="move-n">{r.n}.</span>
          {[r.w, r.b].map((m) =>
            m ? (
              <button key={m[1]} className={'move' + (m[1] === cur ? ' on' : '')} onClick={() => onPick?.(m[1])}>
                {nota(m[0])}
                {icons?.[m[1]]}
              </button>
            ) : null,
          )}
        </span>
      ))}
    </div>
  );
}

export function EvalChip({ score, text }: { score: Score | null; text?: string }) {
  const L = useL();
  return (
    <div className="eval-row">
      <div className={'eval-chip' + (score && score.cp < 0 ? ' neg' : '')}>{score ? formatScore(score) : '…'}</div>
      <div className="eval-text">{text ?? L('Počítám…', 'Thinking…')}</div>
    </div>
  );
}

export function EvalBar({ score, flipped }: { score: Score | null; flipped?: boolean }) {
  const cp = score ? Math.max(-1000, Math.min(1000, score.cp)) : 0;
  const white = 50 + 50 * (2 / (1 + Math.exp(-cp / 250)) - 1);
  return (
    <div className={'evalbar' + (flipped ? ' flipped' : '')} aria-label="Eval">
      <div className="evalbar-white" style={{ height: white + '%' }} />
    </div>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <span>{label}</span>
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-ui" aria-hidden="true" />
    </label>
  );
}

export function Modal({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

/** Avatar soupeře – fotka (trenéři, vlastní) nebo emoji. */
export function BotAvatar({ bot }: { bot: Bot }) {
  if (bot.photo) {
    const src = bot.photo.startsWith('data:') ? bot.photo : import.meta.env.BASE_URL + bot.photo;
    return <img className="avatar-img" src={src} alt="" draggable={false} />;
  }
  return <>{bot.avatar}</>;
}

/** Vyskakovací oznámení o novém odznaku */
export function AchievementToast() {
  const L = useL();
  const [list, setList] = useState<Achievement[]>([]);
  useEffect(
    () =>
      onAchievement((a) => {
        setList((l) => [...l, ...a]);
        setTimeout(() => setList((l) => l.slice(a.length)), 3500);
      }),
    [],
  );
  if (!list.length) return null;
  return (
    <div className="toast-wrap">
      {list.map((a) => (
        <div key={a.id} className="toast">
          <span className="toast-icon">{a.icon}</span>
          <span>
            <span className="overline block">{L('Nový odznak!', 'New badge!')}</span>
            <span className="strong">{a.name[L.lang]}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

/** Jednoduchý graf (Elo, rating úloh) */
export function Sparkline({ values, height = 60 }: { values: number[]; height?: number }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${height - ((v - min) / span) * (height - 8) - 4}`).join(' ');
  return (
    <svg className="spark" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
