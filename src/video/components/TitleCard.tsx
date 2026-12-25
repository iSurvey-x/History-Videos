import React from 'react';
import { interpolate, spring } from 'remotion';

interface TitleCardProps {
  title: string;
  localFrame: number;
  fps: number;
  width: number;
  height: number;
}

export const TitleCard: React.FC<TitleCardProps> = ({
  title,
  localFrame,
  fps,
  width,
  height,
}) => {
  const isPortrait = height > width;
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 110, mass: 0.9 },
  });
  const opacity = interpolate(localFrame, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
  const cardScale = interpolate(pop, [0, 1], [0.88, 1]);
  const lineDraw = interpolate(localFrame, [6, 28], [0, 1], { extrapolateRight: 'clamp' });

  const cardW = isPortrait ? 860 : 980;
  const cardH = isPortrait ? 310 : 250;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: isPortrait ? 180 : 88,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        opacity,
        transform: `scale(${cardScale})`,
      }}
    >
      <svg width={cardW} height={cardH} viewBox={`0 0 ${cardW} ${cardH}`}>
        <defs>
          <linearGradient id="tc-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#26121d" stopOpacity={0.94} />
            <stop offset="100%" stopColor="#120c18" stopOpacity={0.96} />
          </linearGradient>
          <linearGradient id="tc-gold" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9c6f1d" />
            <stop offset="50%" stopColor="#ffe599" />
            <stop offset="100%" stopColor="#9c6f1d" />
          </linearGradient>
        </defs>

        {/* Ornate double-framed gothic card */}
        <rect
          x={10}
          y={10}
          width={cardW - 20}
          height={cardH - 20}
          rx={22}
          fill="url(#tc-bg)"
          stroke="url(#tc-gold)"
          strokeWidth={4}
        />
        <rect
          x={22}
          y={22}
          width={cardW - 44}
          height={cardH - 44}
          rx={15}
          fill="none"
          stroke="url(#tc-gold)"
          strokeWidth={1.5}
          opacity={0.65}
        />

        {/* Small crown emblem centered at top */}
        <g transform={`translate(${cardW / 2}, 48)`}>
          <path
            d="M -24 10 L -20 -12 L -9 0 L 0 -18 L 9 0 L 20 -12 L 24 10 Z"
            fill="url(#tc-gold)"
            stroke="#3a2505"
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <circle cx={-20} cy={-14} r={3} fill="#fff3c7" />
          <circle cx={0} cy={-20} r={3.5} fill="#fff3c7" />
          <circle cx={20} cy={-14} r={3} fill="#fff3c7" />
        </g>

        {/* Drawn gold filigree divider */}
        <line
          x1={cardW / 2 - 220 * lineDraw}
          y1={84}
          x2={cardW / 2 + 220 * lineDraw}
          y2={84}
          stroke="url(#tc-gold)"
          strokeWidth={2.5}
          strokeLinecap="round"
        />

        {/* Episode title */}
        <text
          x={cardW / 2}
          y={isPortrait ? 168 : 148}
          textAnchor="middle"
          fill="#ffebc0"
          fontFamily='Georgia, "Times New Roman", serif'
          fontSize={isPortrait ? 66 : 62}
          fontWeight={700}
          letterSpacing="0.03em"
        >
          {title}
        </text>

        {/* Bottom flourish divider */}
        <line
          x1={cardW / 2 - 140 * lineDraw}
          y1={isPortrait ? 216 : 188}
          x2={cardW / 2 + 140 * lineDraw}
          y2={isPortrait ? 216 : 188}
          stroke="url(#tc-gold)"
          strokeWidth={2}
          strokeLinecap="round"
        />
        <text
          x={cardW / 2}
          y={isPortrait ? 256 : 220}
          textAnchor="middle"
          fill="#d9b25f"
          fontFamily='system-ui, -apple-system, sans-serif'
          fontSize={isPortrait ? 22 : 19}
          fontWeight={700}
          letterSpacing="0.26em"
        >
          HISTORY TALES
        </text>
      </svg>
    </div>
  );
};
