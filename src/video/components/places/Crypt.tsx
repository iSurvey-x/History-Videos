import React from 'react';

interface CryptProps {
  frame: number;
  width: number;
  height: number;
  fps: number;
}

const DUST_MOTES = Array.from({ length: 24 }, (_, i) => ({
  x: ((i * 197 + 43) % 100) / 100,
  y: ((i * 311 + 19) % 100) / 100,
  r: 1.8 + (i % 4) * 1.1,
  speed: 0.14 + (i % 5) * 0.05,
  phase: i * 1.17,
}));

const BRICK_ROWS = 14;

export const Crypt: React.FC<CryptProps> = ({ frame, width, height, fps }) => {
  const t = frame / fps;
  const isPortrait = height > width;
  const floorY = isPortrait ? height * 0.68 : height * 0.72;
  const archCenterX = width * 0.5;
  const archW = isPortrait ? width * 0.84 : width * 0.56;
  const archTopY = isPortrait ? height * 0.16 : height * 0.08;

  // Gentle organic torch flicker
  const flickerL = 0.88 + 0.12 * Math.sin(t * 11.3) * Math.cos(t * 7.1);
  const flickerR = 0.9 + 0.1 * Math.sin(t * 9.7 + 1.4) * Math.cos(t * 6.3 + 0.8);

  const torchLeftX = isPortrait ? width * 0.15 : width * 0.2;
  const torchRightX = isPortrait ? width * 0.85 : width * 0.8;
  const torchY = isPortrait ? height * 0.42 : height * 0.36;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: 'absolute', inset: 0, display: 'block' }}
    >
      <defs>
        <linearGradient id="crypt-wall-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0d111d" />
          <stop offset="45%" stopColor="#1c2235" />
          <stop offset="100%" stopColor="#131726" />
        </linearGradient>

        <linearGradient id="crypt-recess-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#080b13" />
          <stop offset="70%" stopColor="#141928" />
          <stop offset="100%" stopColor="#1d2233" />
        </linearGradient>

        <linearGradient id="crypt-floor-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#262b3d" />
          <stop offset="45%" stopColor="#1a1f2f" />
          <stop offset="100%" stopColor="#0f121d" />
        </linearGradient>

        <linearGradient id="crypt-pillar-grad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#161b29" />
          <stop offset="32%" stopColor="#353d56" />
          <stop offset="68%" stopColor="#272e42" />
          <stop offset="100%" stopColor="#121622" />
        </linearGradient>

        <radialGradient id="torch-glow-l" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffcf70" stopOpacity={0.55 * flickerL} />
          <stop offset="28%" stopColor="#ff8c33" stopOpacity={0.28 * flickerL} />
          <stop offset="65%" stopColor="#b3471e" stopOpacity={0.08 * flickerL} />
          <stop offset="100%" stopColor="#000000" stopOpacity={0} />
        </radialGradient>

        <radialGradient id="torch-glow-r" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffcf70" stopOpacity={0.52 * flickerR} />
          <stop offset="28%" stopColor="#ff8c33" stopOpacity={0.26 * flickerR} />
          <stop offset="65%" stopColor="#b3471e" stopOpacity={0.07 * flickerR} />
          <stop offset="100%" stopColor="#000000" stopOpacity={0} />
        </radialGradient>

        <radialGradient id="crypt-vignette" cx="50%" cy="48%" r="72%">
          <stop offset="55%" stopColor="#000000" stopOpacity={0} />
          <stop offset="100%" stopColor="#05070d" stopOpacity={0.62} />
        </radialGradient>

        <linearGradient id="fog-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6979a3" stopOpacity={0} />
          <stop offset="50%" stopColor="#7a8bb5" stopOpacity={0.14} />
          <stop offset="100%" stopColor="#1e2436" stopOpacity={0} />
        </linearGradient>

        <linearGradient id="flame-outer" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#ff5514" />
          <stop offset="55%" stopColor="#ff9f2e" />
          <stop offset="100%" stopColor="#ffe77a" />
        </linearGradient>
      </defs>

      {/* Main back stone wall */}
      <rect x={0} y={0} width={width} height={height} fill="url(#crypt-wall-grad)" />

      {/* Subtle masonry brick courses */}
      <g opacity={0.34}>
        {Array.from({ length: BRICK_ROWS }, (_, row) => {
          const rowH = floorY / BRICK_ROWS;
          const y = row * rowH;
          const cols = isPortrait ? 6 : 10;
          const colW = width / cols;
          const stagger = row % 2 === 0 ? 0 : colW * 0.5;
          return (
            <g key={row}>
              <line x1={0} y1={y} x2={width} y2={y} stroke="#0a0d16" strokeWidth={2.5} />
              {Array.from({ length: cols + 1 }, (_, col) => {
                const bx = col * colW - stagger;
                const shade = (row * 7 + col * 13) % 5;
                const fill =
                  shade === 0 ? '#2b3349' : shade === 2 ? '#23293c' : shade === 4 ? '#313952' : 'transparent';
                return (
                  <g key={col}>
                    {fill !== 'transparent' && (
                      <rect
                        x={bx + 2}
                        y={y + 2}
                        width={colW - 4}
                        height={rowH - 4}
                        rx={3}
                        fill={fill}
                        opacity={0.45}
                      />
                    )}
                    <line x1={bx} y1={y} x2={bx} y2={y + rowH} stroke="#0a0d16" strokeWidth={2} />
                  </g>
                );
              })}
            </g>
          );
        })}
      </g>

      {/* Central gothic pointed archway recess */}
      <g>
        <path
          d={`M ${archCenterX - archW / 2} ${floorY}
              L ${archCenterX - archW / 2} ${archTopY + archW * 0.34}
              Q ${archCenterX - archW / 2} ${archTopY + archW * 0.08} ${archCenterX} ${archTopY}
              Q ${archCenterX + archW / 2} ${archTopY + archW * 0.08} ${archCenterX + archW / 2} ${archTopY + archW * 0.34}
              L ${archCenterX + archW / 2} ${floorY} Z`}
          fill="url(#crypt-recess-grad)"
          stroke="#2f374f"
          strokeWidth={18}
        />
        {/* Inner stone molding rib */}
        <path
          d={`M ${archCenterX - archW / 2 + 24} ${floorY}
              L ${archCenterX - archW / 2 + 24} ${archTopY + archW * 0.35}
              Q ${archCenterX - archW / 2 + 24} ${archTopY + archW * 0.11} ${archCenterX} ${archTopY + 26}
              Q ${archCenterX + archW / 2 - 24} ${archTopY + archW * 0.11} ${archCenterX + archW / 2 - 24} ${archTopY + archW * 0.35}
              L ${archCenterX + archW / 2 - 24} ${floorY}`}
          fill="none"
          stroke="#404a68"
          strokeWidth={4}
          opacity={0.55}
        />

        {/* Narrow vaulted stained-glass slit / moonbeam window inside arch */}
        <path
          d={`M ${archCenterX - 36} ${archTopY + 230}
              L ${archCenterX - 36} ${archTopY + 130}
              Q ${archCenterX} ${archTopY + 75} ${archCenterX + 36} ${archTopY + 130}
              L ${archCenterX + 36} ${archTopY + 230} Z`}
          fill="#2f4370"
          opacity={0.62}
          stroke="#192033"
          strokeWidth={6}
        />
        <line x1={archCenterX} y1={archTopY + 95} x2={archCenterX} y2={archTopY + 230} stroke="#192033" strokeWidth={4} />
        <line x1={archCenterX - 36} y1={archTopY + 162} x2={archCenterX + 36} y2={archTopY + 162} stroke="#192033" strokeWidth={4} />

        {/* Subtle moonlight shaft */}
        <polygon
          points={`${archCenterX - 34},${archTopY + 230} ${archCenterX + 34},${archTopY + 230} ${archCenterX + archW * 0.3},${floorY} ${archCenterX - archW * 0.15},${floorY}`}
          fill="#6d8fd1"
          opacity={0.075}
        />

        {/* Background iron bars / recessed sarcophagus shelf silhouettes */}
        <rect x={archCenterX - archW * 0.36} y={floorY - 125} width={archW * 0.72} height={16} rx={3} fill="#252c40" />
        <rect x={archCenterX - archW * 0.32} y={floorY - 109} width={archW * 0.64} height={109} fill="#181d2c" />
        {[-0.2, 0, 0.2].map((off, idx) => (
          <rect
            key={idx}
            x={archCenterX + archW * off - 34}
            y={floorY - 82}
            width={68}
            height={44}
            rx={6}
            fill="#121623"
            stroke="#2a3147"
            strokeWidth={2}
          />
        ))}
        {/* Carved heraldic crest at arch keystone */}
        <g transform={`translate(${archCenterX}, ${archTopY + 2})`}>
          <polygon points="0,-24 22,-8 14,22 -14,22 -22,-8" fill="#3a435e" stroke="#1b2030" strokeWidth={3} />
          <circle cx={0} cy={0} r={6} fill="#a88132" opacity={0.65} />
        </g>
      </g>

      {/* Framing stone pillars */}
      {[0, 1].map((side) => {
        const px = side === 0 ? (isPortrait ? -18 : width * 0.05) : isPortrait ? width - 64 : width * 0.9;
        const pw = isPortrait ? 82 : 96;
        return (
          <g key={side}>
            <rect x={px} y={0} width={pw} height={floorY + 12} fill="url(#crypt-pillar-grad)" />
            {/* Pillar base plinth */}
            <rect x={px - 10} y={floorY - 38} width={pw + 20} height={46} rx={5} fill="#2a3146" stroke="#111521" strokeWidth={3} />
            <rect x={px - 14} y={floorY - 8} width={pw + 28} height={22} rx={3} fill="#1e2434" />
            {/* Subtle vertical flute lines */}
            <line x1={px + pw * 0.3} y1={0} x2={px + pw * 0.3} y2={floorY - 38} stroke="#161a26" strokeWidth={2} opacity={0.7} />
            <line x1={px + pw * 0.7} y1={0} x2={px + pw * 0.7} y2={floorY - 38} stroke="#444e6e" strokeWidth={2} opacity={0.35} />
          </g>
        );
      })}

      {/* Warm radial torchlight glow behind characters */}
      <circle cx={torchLeftX} cy={torchY - 40} r={isPortrait ? 340 : 380} fill="url(#torch-glow-l)" />
      <circle cx={torchRightX} cy={torchY - 40} r={isPortrait ? 340 : 380} fill="url(#torch-glow-r)" />

      {/* Iron wall sconces + flickering flames */}
      {[
        { x: torchLeftX, f: flickerL, seed: 0 },
        { x: torchRightX, f: flickerR, seed: 1.7 },
      ].map(({ x, f, seed }, idx) => {
        const sway = Math.sin(t * 9.5 + seed) * 5;
        return (
          <g key={idx} transform={`translate(${x}, ${torchY})`}>
            {/* Wall iron bracket */}
            <rect x={-16} y={-8} width={32} height={46} rx={5} fill="#1d202b" stroke="#0d0f17" strokeWidth={2} />
            <path d="M -10 18 L 10 18 L 6 58 L -6 58 Z" fill="#2a2d3a" stroke="#101219" strokeWidth={2} />
            {/* Torch wooden handle */}
            <rect x={-6} y={-28} width={12} height={64} rx={3} fill="#4d3422" />
            {/* Torch pitch bowl */}
            <path d="M -18 -26 L 18 -26 L 11 -10 L -11 -10 Z" fill="#282a33" stroke="#11131a" strokeWidth={2} />
            {/* Outer flame */}
            <path
              d={`M -14 -26 Q ${-18 + sway * 0.4} -62 ${sway} ${-96 * f} Q ${20 + sway * 0.4} -62 14 -26 Z`}
              fill="url(#flame-outer)"
            />
            {/* Inner hot core */}
            <path
              d={`M -7 -26 Q ${-8 + sway * 0.25} -48 ${sway * 0.6} ${-66 * f} Q ${9 + sway * 0.25} -48 7 -26 Z`}
              fill="#fff3bd"
            />
            {/* Rising ember spark */}
            <circle
              cx={Math.sin(t * 3 + seed) * 14}
              cy={-95 - ((t * 55 + seed * 30) % 90)}
              r={2.5}
              fill="#ffd27d"
              opacity={Math.max(0, 1 - ((t * 55 + seed * 30) % 90) / 90)}
            />
          </g>
        );
      })}

      {/* Flagstone perspective floor */}
      <rect x={0} y={floorY} width={width} height={height - floorY} fill="url(#crypt-floor-grad)" />
      <line x1={0} y1={floorY} x2={width} y2={floorY} stroke="#3c4560" strokeWidth={4} opacity={0.7} />

      <g stroke="#0c0f19" strokeWidth={2.5} opacity={0.55}>
        {[0.18, 0.42, 0.72].map((frac, idx) => {
          const y = floorY + (height - floorY) * frac;
          return <line key={idx} x1={0} y1={y} x2={width} y2={y} />;
        })}
        {[-0.45, -0.22, 0, 0.22, 0.45].map((off, idx) => (
          <line
            key={idx}
            x1={width * 0.5 + width * off * 0.55}
            y1={floorY}
            x2={width * 0.5 + width * off * 1.45}
            y2={height}
          />
        ))}
      </g>

      {/* Low drifting crypt mist */}
      <rect
        x={Math.sin(t * 0.45) * 30 - 30}
        y={floorY - 60}
        width={width + 60}
        height={130}
        fill="url(#fog-grad)"
      />

      {/* Ambient floating dust motes */}
      <g>
        {DUST_MOTES.map((m, idx) => {
          const x = ((m.x + Math.sin(t * m.speed + m.phase) * 0.03) * width + width) % width;
          const y = ((m.y - t * m.speed * 0.04) % 1 + 1) % 1 * (floorY + 120);
          const alpha = 0.22 + 0.22 * Math.sin(t * 1.8 + m.phase);
          return <circle key={idx} cx={x} cy={y} r={m.r} fill="#ffe4ad" opacity={alpha} />;
        })}
      </g>

      {/* Subtle corner vignette */}
      <rect x={0} y={0} width={width} height={height} fill="url(#crypt-vignette)" />
    </svg>
  );
};
