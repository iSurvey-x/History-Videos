import React from 'react';

interface MonkProps {
  x: number;
  y: number;
  scale?: number;
  mouthOpen: number; // 0..1 driven by audio RMS
  action: string;
  frame: number;
  fps: number;
}

/**
 * MONK: Small, round, nervous monk in a brown hooded wool robe with rope cincture,
 * classic tonsure hair fringe, worried brows, trembling pushing pose, and lip sync.
 */
export const Monk: React.FC<MonkProps> = ({
  x,
  y,
  scale = 1,
  mouthOpen,
  action,
  frame,
  fps,
}) => {
  const t = frame / fps;
  const isPushing = action === 'push coffin';

  // Nervous tremble / heave cycle while pushing coffin
  const heave = isPushing ? Math.sin(t * 14) : Math.sin(t * 2.4) * 0.2;
  const strainX = isPushing ? heave * 5 : 0;
  const strainY = isPushing ? Math.abs(heave) * 3 : Math.sin(t * 2.4) * 2.5;
  const leanDeg = isPushing ? 16 + heave * 3.5 : Math.sin(t * 1.8) * 1.5;

  // Blinking
  const blinkPhase = (t + 1.9) % 2.9;
  const isBlinking = blinkPhase > 2.75;

  // Articulated mouth geometry driven by audio amplitude
  const mouthH = 5 + mouthOpen * 26;
  const mouthW = isPushing ? 24 + mouthOpen * 10 : 18 + mouthOpen * 8;

  // Darting nervous pupil
  const pupilShiftX = isPushing ? 4 : Math.sin(t * 2.7) * 3.5;

  return (
    <g transform={`translate(${x + strainX}, ${y + strainY}) scale(${scale})`}>
      <defs>
        <linearGradient id="monk-robe" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7c5941" />
          <stop offset="52%" stopColor="#5e412e" />
          <stop offset="100%" stopColor="#3c281b" />
        </linearGradient>
        <radialGradient id="monk-skin" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#f3cfb2" />
          <stop offset="70%" stopColor="#e0b08d" />
          <stop offset="100%" stopColor="#c49270" />
        </radialGradient>
      </defs>

      {/* Ground contact shadow */}
      <ellipse cx={-4} cy={8} rx={78} ry={16} fill="#05070c" opacity={0.55} />

      {/* Stubby sandals peeking under robe */}
      <g>
        <ellipse cx={-34 + (isPushing ? -10 : 0)} cy={-2} rx={22} ry={10} fill="#362216" stroke="#180e08" strokeWidth={3} />
        <ellipse cx={24 + (isPushing ? 12 : 0)} cy={0} rx={22} ry={10} fill="#362216" stroke="#180e08" strokeWidth={3} />
      </g>

      <g transform={`rotate(${leanDeg}, 0, -24)`}>
        {/* Back hooded cowl */}
        <path
          d="M -68 -148 Q -92 -192 -56 -222 L 26 -218 Q 52 -192 26 -146 Z"
          fill="#493122"
          stroke="#1c110a"
          strokeWidth={4}
        />

        {/* Small round wool robe torso */}
        <path
          d="M -78 -14
             C -98 -68, -94 -146, -54 -176
             C -16 -196, 36 -192, 62 -162
             C 96 -122, 92 -58, 72 -14 Z"
          fill="url(#monk-robe)"
          stroke="#1c110a"
          strokeWidth={4}
          strokeLinejoin="round"
        />

        {/* Robe vertical cloth fold */}
        <path d="M -28 -146 Q -34 -88 -26 -22" fill="none" stroke="#3c281b" strokeWidth={3.5} opacity={0.6} />
        <path d="M 18 -142 Q 26 -86 18 -20" fill="none" stroke="#8a654b" strokeWidth={3} opacity={0.38} />

        {/* Draped shoulder collar */}
        <path
          d="M -64 -162 Q -6 -136 60 -158 Q 54 -180 0 -184 Q -52 -180 -64 -162 Z"
          fill="#6d4c37"
          stroke="#1c110a"
          strokeWidth={3.5}
        />

        {/* Braided hemp rope belt */}
        <path
          d="M -82 -88 Q 0 -68 82 -86"
          fill="none"
          stroke="#c9a870"
          strokeWidth={11}
          strokeLinecap="round"
        />
        <path
          d="M -82 -88 Q 0 -68 82 -86"
          fill="none"
          stroke="#8a6d42"
          strokeWidth={3}
          strokeDasharray="6 6"
        />
        {/* Dangling rope knot */}
        <path d="M -10 -78 L -18 -26 M 2 -77 L 10 -32" stroke="#c9a870" strokeWidth={7} strokeLinecap="round" />
        <circle cx={-4} cy={-78} r={8.5} fill="#d6b67c" stroke="#5e4726" strokeWidth={2.5} />

        {/* Round nervous head */}
        <g transform={`translate(2, -214) rotate(${isPushing ? -8 : 0})`}>
          {/* Ears */}
          <circle cx={-56} cy={4} r={12} fill="#deb08e" stroke="#332014" strokeWidth={3} />
          <circle cx={56} cy={4} r={12} fill="#deb08e" stroke="#332014" strokeWidth={3} />

          {/* Main round head */}
          <circle cx={0} cy={0} r={58} fill="url(#monk-skin)" stroke="#2b1b11" strokeWidth={4} />

          {/* Classic tonsure dark hair ring around sides & back */}
          <path
            d="M -56 -2 C -62 -28, -42 -42, -26 -30 C -40 -22, -46 -6, -44 10 Z"
            fill="#473022"
            stroke="#24160e"
            strokeWidth={2.5}
          />
          <path
            d="M 56 -2 C 62 -28, 42 -42, 26 -30 C 40 -22, 46 -6, 44 10 Z"
            fill="#473022"
            stroke="#24160e"
            strokeWidth={2.5}
          />
          <path
            d="M -42 -36 Q 0 -64 42 -36 Q 28 -44 0 -46 Q -28 -44 -42 -36 Z"
            fill="#473022"
            opacity={0.85}
          />

          {/* Shiny bald tonsure crown highlight */}
          <ellipse cx={-12} cy={-38} rx={16} ry={6} fill="#ffe8d4" opacity={0.45} />

          {/* Rosy nervous cheeks */}
          <ellipse cx={-28} cy={14} rx={12} ry={7.5} fill="#d97c68" opacity={isPushing ? 0.52 : 0.35} />
          <ellipse cx={30} cy={14} rx={12} ry={7.5} fill="#d97c68" opacity={isPushing ? 0.52 : 0.35} />

          {/* Big nervous eyes */}
          {[-18, 22].map((ex, idx) => (
            <g key={idx} transform={`translate(${ex}, -4)`}>
              <ellipse cx={0} cy={0} rx={12} ry={isBlinking ? 2 : 13} fill="#fffaf2" stroke="#24170f" strokeWidth={2.8} />
              {!isBlinking && (
                <>
                  <circle cx={pupilShiftX * 0.7} cy={1} r={5.2} fill="#1d1815" />
                  <circle cx={pupilShiftX * 0.7 - 2} cy={-2.5} r={2} fill="#ffffff" />
                </>
              )}
            </g>
          ))}

          {/* Worried upturned eyebrows */}
          <path d="M -32 -18 Q -18 -30 -4 -20" fill="none" stroke="#362216" strokeWidth={4.5} strokeLinecap="round" />
          <path d="M 8 -20 Q 22 -30 36 -18" fill="none" stroke="#362216" strokeWidth={4.5} strokeLinecap="round" />

          {/* Round nose */}
          <ellipse cx={4} cy={10} rx={8} ry={6.5} fill="#e6ac88" stroke="#633c26" strokeWidth={2.2} />

          {/* Articulated lip-sync mouth */}
          <g transform={`translate(2, 30)`}>
            {mouthOpen > 0.08 ? (
              <>
                <rect
                  x={-mouthW / 2}
                  y={-mouthH / 2}
                  width={mouthW}
                  height={mouthH}
                  rx={Math.min(mouthW, mouthH) * 0.45}
                  fill="#4a161b"
                  stroke="#26120c"
                  strokeWidth={2.8}
                />
                {/* Upper teeth hint when yelling */}
                {mouthOpen > 0.32 && (
                  <rect x={-mouthW * 0.36} y={-mouthH * 0.4} width={mouthW * 0.72} height={mouthH * 0.24} rx={2} fill="#fff4e0" />
                )}
                {/* Tongue */}
                <ellipse cx={0} cy={mouthH * 0.25} rx={mouthW * 0.26} ry={mouthH * 0.2} fill="#c44a55" />
              </>
            ) : (
              <path
                d={isPushing ? 'M -12 2 Q 0 -6 12 2' : 'M -11 0 Q 0 5 11 -1'}
                fill="none"
                stroke="#361f14"
                strokeWidth={3.5}
                strokeLinecap="round"
              />
            )}
          </g>

          {/* Animated flying nervous sweat drops */}
          {(isPushing || mouthOpen > 0.4) && (
            <g>
              {[0, 1].map((idx) => {
                const p = (t * 2.1 + idx * 0.5) % 1;
                const sx = idx === 0 ? -48 - p * 26 : 44 + p * 20;
                const sy = -30 - p * 22 + p * p * 38;
                return (
                  <path
                    key={idx}
                    d={`M ${sx} ${sy - 8} Q ${sx + 7} ${sy + 3} ${sx} ${sy + 8} Q ${sx - 7} ${sy + 3} ${sx} ${sy - 8} Z`}
                    fill="#9ad9ff"
                    stroke="#336b8f"
                    strokeWidth={1.6}
                    opacity={1 - p * 0.85}
                  />
                );
              })}
            </g>
          )}
        </g>

        {/* Arms & hands — braced forward for 'push coffin', clasped nervously otherwise */}
        {isPushing ? (
          <g>
            {/* Back pushing arm */}
            <path
              d="M 28 -144 Q 72 -136 106 -128"
              fill="none"
              stroke="#4a3122"
              strokeWidth={30}
              strokeLinecap="round"
            />
            <circle cx={112} cy={-128} r={16} fill="#deb08e" stroke="#2b1b11" strokeWidth={3} />
            {/* Front pushing arm */}
            <path
              d="M 14 -128 Q 62 -118 100 -106"
              fill="none"
              stroke="#684934"
              strokeWidth={32}
              strokeLinecap="round"
            />
            <path
              d="M 14 -128 Q 62 -118 100 -106"
              fill="none"
              stroke="#1c110a"
              strokeWidth={3.5}
              strokeDasharray="0 0"
              opacity={0.01}
            />
            <circle cx={106} cy={-106} r={17} fill="#ecc09e" stroke="#2b1b11" strokeWidth={3} />
          </g>
        ) : (
          <g>
            <path
              d="M -42 -138 Q -18 -106 0 -114"
              fill="none"
              stroke="#684934"
              strokeWidth={28}
              strokeLinecap="round"
            />
            <path
              d="M 46 -138 Q 22 -106 4 -114"
              fill="none"
              stroke="#5c3f2c"
              strokeWidth={28}
              strokeLinecap="round"
            />
            <circle cx={2} cy={-114} r={15} fill="#ecc09e" stroke="#2b1b11" strokeWidth={3} />
          </g>
        )}
      </g>
    </g>
  );
};
