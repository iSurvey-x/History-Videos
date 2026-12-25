import React from 'react';

interface CoffinProps {
  x: number;
  y: number;
  scale?: number;
  pushIntensity?: number;
  frame: number;
  fps: number;
}

export const Coffin: React.FC<CoffinProps> = ({
  x,
  y,
  scale = 1,
  pushIntensity = 0,
  frame,
  fps,
}) => {
  const t = frame / fps;
  // Subtle straining shudder when the monk pushes it
  const rattleX = pushIntensity > 0 ? Math.sin(t * 36) * 2.5 * pushIntensity : 0;
  const rattleY = pushIntensity > 0 ? Math.abs(Math.sin(t * 22)) * -1.8 * pushIntensity : 0;

  return (
    <g transform={`translate(${x + rattleX}, ${y + rattleY}) scale(${scale})`}>
      {/* Ground contact shadow */}
      <ellipse cx={20} cy={12} rx={215} ry={26} fill="#070910" opacity={0.62} />

      {/* Heavy wooden coffin body (angled slightly for depth) */}
      <defs>
        <linearGradient id="coffin-wood-main" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5a3c28" />
          <stop offset="45%" stopColor="#422a1b" />
          <stop offset="100%" stopColor="#28180e" />
        </linearGradient>
        <linearGradient id="coffin-lid-top" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#734e34" />
          <stop offset="50%" stopColor="#593a24" />
          <stop offset="100%" stopColor="#3c2516" />
        </linearGradient>
        <linearGradient id="coffin-iron" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5d6373" />
          <stop offset="50%" stopColor="#343844" />
          <stop offset="100%" stopColor="#1e212a" />
        </linearGradient>
      </defs>

      {/* Main vertical side wall */}
      <polygon
        points="-180,-115 160,-115 215,-68 185,4 -165,4 -195,-58"
        fill="url(#coffin-wood-main)"
        stroke="#180e08"
        strokeWidth={5}
        strokeLinejoin="round"
      />

      {/* Beveled coffin lid perspective plane */}
      <polygon
        points="-165,-145 140,-145 198,-100 160,-115 -180,-115 -192,-100"
        fill="url(#coffin-lid-top)"
        stroke="#180e08"
        strokeWidth={4}
        strokeLinejoin="round"
      />

      {/* Wood plank seams */}
      <g stroke="#24160d" strokeWidth={2.5} opacity={0.7}>
        <line x1={-172} y1={-76} x2={198} y2={-76} />
        <line x1={-182} y1={-36} x2={196} y2={-36} />
      </g>

      {/* Forged iron straps + rivets */}
      {[-120, -10, 105].map((sx, idx) => (
        <g key={idx}>
          <rect x={sx - 10} y={-116} width={20} height={119} fill="url(#coffin-iron)" stroke="#14161e" strokeWidth={2} />
          <circle cx={sx} cy={-96} r={3.5} fill="#8a92a8" />
          <circle cx={sx} cy={-56} r={3.5} fill="#8a92a8" />
          <circle cx={sx} cy={-16} r={3.5} fill="#8a92a8" />
        </g>
      ))}

      {/* Carved brass/iron gothic emblem on front side */}
      <g transform="translate(46, -56)">
        <rect x={-5} y={-30} width={10} height={60} rx={2} fill="#8d6e34" stroke="#291c0a" strokeWidth={1.8} />
        <rect x={-18} y={-14} width={36} height={10} rx={2} fill="#8d6e34" stroke="#291c0a" strokeWidth={1.8} />
      </g>

      {/* Dust puffs kicked up under base while pushing */}
      {pushIntensity > 0 && (
        <g>
          {[0, 1, 2, 3].map((i) => {
            const p = (t * 2.2 + i * 0.25) % 1;
            const px = 145 + i * 18 + p * 42;
            const py = 4 - p * 36;
            const r = 10 + p * 22;
            return (
              <circle
                key={i}
                cx={px}
                cy={py}
                r={r}
                fill="#9c958d"
                opacity={(1 - p) * 0.36 * pushIntensity}
              />
            );
          })}
        </g>
      )}
    </g>
  );
};
