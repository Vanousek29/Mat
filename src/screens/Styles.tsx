import { BottomNav } from '../components/ui';
import { Piece } from '../components/Piece';
import { settingsStore, updateSettings, useStore } from '../store/storage';
import { BOARDS, THEMES, boardById, type BoardColors } from '../theme/themes';
import { PIECE_SETS, pieceSetById, type PieceSet, type PieceType } from '../theme/pieces';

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
  const s = useStore(settingsStore);
  return (
    <div className="screen">
      <header className="home-head">
        <div className="logo-text">Styly</div>
      </header>
      <main className="scroll pad stack">
        {(['serious', 'funny'] as const).map((kind) => (
          <section key={kind} className="stack">
            <div className="overline">{kind === 'serious' ? 'Seriózní' : 'Funny'}</div>
            {THEMES.filter((t) => t.kind === kind).map((t) => (
              <button
                key={t.id}
                className={'theme-card' + (s.themeId === t.id ? ' on' : '')}
                style={{ background: t.colors.bg, color: t.colors.text, fontFamily: t.font, borderColor: s.themeId === t.id ? t.colors.accent : t.colors.border }}
                onClick={() => updateSettings({ themeId: t.id, boardId: null, piecesId: null })}
              >
                <span className="theme-head">
                  <span className="theme-name" style={{ fontFamily: t.displayFont }}>{t.name}</span>
                  {s.themeId === t.id && <span className="theme-on" style={{ background: t.colors.accent, color: t.colors.accentText }}>Aktivní</span>}
                </span>
                <span className="theme-desc" style={{ color: t.colors.muted }}>{t.desc}</span>
                <Strip board={boardById(t.board)} set={pieceSetById(t.pieces)} />
              </button>
            ))}
          </section>
        ))}

        <section className="card stack">
          <div className="card-title">Šachovnice</div>
          <p className="muted small">Šachovnici a figurky si můžeš nakombinovat zvlášť.</p>
          <div className="pick-row">
            <button className={'pick' + (s.boardId === null ? ' on' : '')} onClick={() => updateSettings({ boardId: null })}>
              <span className="pick-sw auto">A</span>Podle stylu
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
          <div className="card-title">Figurky</div>
          <div className="pick-row">
            <button className={'pick' + (s.piecesId === null ? ' on' : '')} onClick={() => updateSettings({ piecesId: null })}>
              <span className="pick-sw auto">A</span>Podle stylu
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
