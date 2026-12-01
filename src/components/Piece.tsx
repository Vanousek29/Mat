import { EYES, type PieceColor, type PieceSet, type PieceType } from '../theme/pieces';

interface Props {
  set: PieceSet;
  type: PieceType;
  color: PieceColor;
  /** Kreslený styl: vyděšené oči (např. figurka, která je napadená) */
  scared?: boolean;
  className?: string;
}

export function Piece({ set, type, color, scared, className }: Props) {
  const look = set[color];
  const [e1, e2, ey] = EYES[type];
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      style={look.glow ? { filter: `drop-shadow(0 0 4px ${look.stroke})` } : undefined}
    >
      <path
        d={set.shapes[type]}
        fill={look.fill}
        stroke={look.stroke ?? 'none'}
        strokeWidth={look.sw ?? 0}
        strokeLinejoin="round"
        shapeRendering={set.pixel ? 'crispEdges' : 'auto'}
      />
      {set.eyes && (
        <g>
          <circle cx={e1} cy={ey} r={scared ? 7.5 : 6} fill="#fff" stroke="#1E1B3A" strokeWidth={2} />
          <circle cx={e2} cy={ey} r={scared ? 7.5 : 6} fill="#fff" stroke="#1E1B3A" strokeWidth={2} />
          <circle cx={e1 + 1.5} cy={ey + (scared ? -1 : 0)} r={scared ? 1.8 : 2.8} fill="#1E1B3A" />
          <circle cx={e2 + 1.5} cy={ey + (scared ? -1 : 0)} r={scared ? 1.8 : 2.8} fill="#1E1B3A" />
        </g>
      )}
    </svg>
  );
}
