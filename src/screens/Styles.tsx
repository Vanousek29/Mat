import { BottomNav } from '../components/ui';
import { Piece } from '../components/Piece';
import { settingsStore, statsStore, updateSettings, useStore } from '../store/storage';
import { BOARDS, THEMES, customBoard, customTheme, type BoardColors, type Theme } from '../theme/themes';
import { PIECE_SETS, pieceSetById, type PieceSet, type PieceType } from '../theme/pieces';
import { boardById } from '../theme/useTheme';
import { useL } from '../i18n';
import { isThemeUnlocked, unlockText } from '../achievements';

const ORDER: PieceType[] = ['k', 'q', 'r', 'b', 'n', 'p'];

function Strip({ board, set }: { board: BoardColors; set: PieceSet }) {
  return (
    <div className="strip">
      {(['w', 'b'] as const).map((c, row) =>
        ORDER.map((t, i) => (
          <div key={c + t} className="strip-sq" style={{ background: (i + row) % 2 ? board.dark : board.light }}>
            <Piece set={set} type={t} color={c} />
          </div>
        )),
      )}
    </div>
  );
}

export function Styles() {
  const L = useL();
  const s = useStore(settingsStore);
  const stats = useStore(statsStore);

  const card = (t: Theme) => {
    const unlocked = isThemeUnlocked(t, stats) || t.kind === 'custom';
    const on = s.themeId === t.id;
    return (
      <button
        key={t.id}
        className={'theme-card' + (on ? ' on' : '') + (unlocked ? '' : ' locked')}
        style={{ background: t.colors.bg, color: t.colors.text, fontFamily: t.font, borderColor: on ? t.colors.accent : t.colors.border }}
        onClick={() => unlocked && updateSettings({ themeId: t.id, boardId: null, piecesId: null })}
      >
        <span className="theme-head">
          <span className="theme-name" style={{ fontFamily: t.displayFont }}>{unlocked ? '' : '🔒 '}{t.name[L.lang]}</span>
          {on && <span className="theme-on" style={{ background: t.colors.accent, color: t.colors.accentText }}>{L('Aktivní', 'Active')}</span>}
        </span>
        <span className="theme-desc" style={{ color: t.colors.muted }}>{unlocked ? t.desc[L.lang] : unlockText(t)[L.lang]}</span>
        <Strip board={t.kind === 'custom' ? customBoard(s.custom) : boardById(t.board)} set={pieceSetById(t.pieces)} />
      </button>
    );
  };

  const ct = customTheme(s.custom);
  const setC = (k: keyof typeof s.custom, v: string) => updateSettings({ custom: { ...s.custom, [k]: v }, themeId: 'custom' });

  return (
    <div className="screen">
      <header className="home-head">
        <div className="logo-text">{L('Styly', 'Styles')}</div>
        <div className="status-pill">{THEMES.filter((t) => isThemeUnlocked(t, stats)).length}/{THEMES.length}</div>
      </header>
      <main className="scroll pad stack">
        {(['serious', 'funny'] as const).map((kind) => (
          <section key={kind} className="stack">
            <div className="overline">{kind === 'serious' ? L('Seriózní', 'Serious') : L('Funny', 'Fun')}</div>
            {THEMES.filter((t) => t.kind === kind).map(card)}
          </section>
        ))}

        <section className="stack">
          <div className="overline">{L('Vlastní styl', 'Custom style')}</div>
          {card(ct)}
          <div className="card stack">
            <div className="color-grid">
              {([['bg', L('Pozadí', 'Background')], ['accent', L('Zvýraznění', 'Accent')], ['light', L('Světlá pole', 'Light squares')], ['dark', L('Tmavá pole', 'Dark squares')]] as const).map(([k, label]) => (
                <label key={k} className="color-pick">
                  <input type="color" value={s.custom[k]} onChange={(e) => setC(k, e.target.value)} />
                  <span className="small">{label}</span>
                </label>
              ))}
            </div>
          </div>
        </section>

        <section className="card stack">
          <div className="card-title">{L('Šachovnice', 'Board')}</div>
          <p className="muted small">{L('Šachovnici a figurky si můžeš nakombinovat zvlášť.', 'Mix and match boards and pieces.')}</p>
          <div className="pick-row">
            <button className={'pick' + (s.boardId === null ? ' on' : '')} onClick={() => updateSettings({ boardId: null })}>
              <span className="pick-sw auto">A</span>{L('Podle stylu', 'From style')}
            </button>
            {BOARDS.map((b) => (
              <button key={b.id} className={'pick' + (s.boardId === b.id ? ' on' : '')} onClick={() => updateSettings({ boardId: b.id })}>
                <span className="pick-sw" style={{ background: `linear-gradient(135deg, ${b.light} 50%, ${b.dark} 50%)` }} />
                {b.name}
              </button>
            ))}
          </div>
        </section>

        <section className="card stack">
          <div className="card-title">{L('Figurky', 'Pieces')}</div>
          <div className="pick-row">
            <button className={'pick' + (s.piecesId === null ? ' on' : '')} onClick={() => updateSettings({ piecesId: null })}>
              <span className="pick-sw auto">A</span>{L('Podle stylu', 'From style')}
            </button>
            {PIECE_SETS.map((p) => (
              <button key={p.id} className={'pick' + (s.piecesId === p.id ? ' on' : '')} onClick={() => updateSettings({ piecesId: p.id })}>
                <span className="pick-sw piece-sw">
                  <Piece set={p} type="n" color="w" />
                </span>
                {p.name}
              </button>
            ))}
          </div>
        </section>
      </main>
      <BottomNav />
    </div>
  );
}
