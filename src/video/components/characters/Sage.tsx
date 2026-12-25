import React from 'react';

interface SageProps {
  x: number;
  y: number;
  scale?: number;
  mouthOpen: number; // 0..1 driven by audio RMS
  action: string;
  frame: number;
  fps: number;
  facing?: 'left' | 'right';
}

/**
 * SAGE: Charcoal raven with glossy layered plumage, burgundy velvet cape
 * with antique gold trim, and an ornate gold crown medallion on a chain.
 */
export const Sage: React.FC<SageProps> = ({
  x,
  y,
  scale = 1,
  mouthOpen,
  action,
  frame,
  fps,
  facing = 'left',
}) => {
  const t = frame / fps;
  const breath = Math.sin(t * 2.3) * 4;
  const capeSway = Math.sin(t * 2.8) * 6 + (action === 'lean in' ? -10 : 0);

  // Subtle blink every ~3.4 seconds
  const blinkPhase = (t + 0.7) % 3.4;
  const isBlinking = blinkPhase > 3.24;

  // Dynamic pose adjustments per action
  const isLeaning = action === 'lean in';
  const isTitleCard = action === 'title card';
  const bodyTilt = isLeaning ? -11 : isTitleCard ? 2 : Math.sin(t * 1.4) * 1.5;
  const headTilt = isLeaning
    ? -8 - mouthOpen * 5
    : isTitleCard
      ? -4 + Math.sin(t * 2.1) * 2
      : mouthOpen * -4;

  // Lower jaw drop angle in degrees for beak lip-sync
  const jawAngle = 2 + mouthOpen * 29;
  const upperLift = -mouthOpen * 6;

  // Gold medallion glint sweep
  const glintPos = ((t * 0.55) % 2.4) - 0.7;

  const flip = facing === 'right' ? -1 : 1;

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale * flip}, ${scale})`}>
      <defs>
        <linearGradient id="sage-feather-dark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3c4358" />
          <stop offset="45%" stopColor="#232836" />
          <stop offset="100%" stopColor="#141720" />
        </linearGradient>
        <linearGradient id="sage-feather-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4f5875" />
          <stop offset="55%" stopColor="#2a3040" />
          <stop offset="100%" stopColor="#171a24" />
        </linearGradient>
        <linearGradient id="sage-cape-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9c2644" />
          <stop offset="50%" stopColor="#72182f" />
          <stop offset="100%" stopColor="#450c1a" />
        </linearGradient>
        <linearGradient id="sage-cape-back" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4a0e1d" />
          <stop offset="100%" stopColor="#28060e" />
        </linearGradient>
        <linearGradient id="sage-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe89c" />
          <stop offset="45%" stopColor="#e3b140" />
          <stop offset="100%" stopColor="#966816" />
        </linearGradient>
        <linearGradient id="sage-beak" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4a5061" />
          <stop offset="100%" stopColor="#1c1f28" />
        </linearGradient>
        <clipPath id="medallion-clip">
          <circle cx={-12} cy={-166} r={24} />
        </clipPath>
      </defs>

      {/* Floor shadow */}
      <ellipse cx={6} cy={8} rx={92} ry={18} fill="#05070c" opacity={0.58} />

      {/* Raven claws & legs */}
      <g stroke="#2a2d36" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M -18 -58 L -24 -12 L -52 0 M -24 -12 L -36 8 M -24 -12 L -4 6" />
        <path d="M 24 -58 L 28 -10 L 0 2 M 28 -10 L 18 10 M 28 -10 L 48 6" />
      </g>

      <g transform={`translate(0, ${breath}) rotate(${bodyTilt}, 0, -40)`}>
        {/* Back tail feathers */}
        <g transform="translate(52, -96) rotate(-18)">
          <path
            d="M 0 0 L 92 48 L 80 70 L -8 24 Z"
            fill="#141720"
            stroke="#0b0d13"
            strokeWidth={3}
          />
          <path
            d="M 8 -8 L 106 24 L 96 48 L -4 14 Z"
            fill="#1e222e"
            stroke="#0b0d13"
            strokeWidth={3}
          />
          <path
            d="M 10 -16 L 98 -2 L 94 20 L 2 8 Z"
            fill="#272d3d"
            stroke="#0b0d13"
            strokeWidth={3}
          />
        </g>

        {/* Cape rear lining billowing behind body */}
        <path
          d={`M 36 -255
              Q 125 -170 ${136 + capeSway} -24
              L ${18 + capeSway * 0.4} -14
              Q 26 -140 16 -248 Z`}
          fill="url(#sage-cape-back)"
          stroke="#1a040a"
          strokeWidth={3}
        />

        {/* Charcoal raven torso */}
        <path
          d="M -68 -148
             C -76 -232, -32 -288, 22 -272
             C 78 -254, 92 -172, 74 -102
             C 56 -36, -34 -36, -64 -96 Z"
          fill="url(#sage-feather-dark)"
          stroke="#0d0f16"
          strokeWidth={4}
        />

        {/* Subtle chest feather sheen arcs */}
        <g fill="none" stroke="#454e68" strokeWidth={3} opacity={0.35} strokeLinecap="round">
          <path d="M -42 -152 Q -22 -136 0 -148" />
          <path d="M -46 -122 Q -20 -106 6 -120" />
          <path d="M -38 -94 Q -16 -80 8 -92" />
        </g>

        {/* Folded wing layer */}
        <g transform={`translate(22, -198) rotate(${isTitleCard ? -8 + Math.sin(t * 2) * 2 : Math.sin(t * 2.2) * 2})`}>
          <path
            d="M -8 -20 C 52 -16, 86 42, 68 128 C 46 138, 12 126, -12 86 C -26 52, -26 2, -8 -20 Z"
            fill="url(#sage-feather-sheen)"
            stroke="#0b0d13"
            strokeWidth={3.5}
          />
          <path d="M 10 38 Q 36 52 54 98" fill="none" stroke="#10131c" strokeWidth={3} opacity={0.65} />
          <path d="M 22 18 Q 48 34 64 78" fill="none" stroke="#5a6585" strokeWidth={2.5} opacity={0.45} />
        </g>

        {/* Burgundy royal cape draped over shoulders */}
        <path
          d={`M -48 -244
              Q 12 -268 72 -246
              Q 118 -170 ${122 + capeSway} -36
              Q 64 -26 ${28 + capeSway * 0.45} -40
              Q 54 -138 14 -202
              Q -22 -184 -48 -208 Z`}
          fill="url(#sage-cape-grad)"
          stroke="#21050d"
          strokeWidth={4}
          strokeLinejoin="round"
        />
        {/* Antique gold cape hem trim */}
        <path
          d={`M ${28 + capeSway * 0.45} -40 Q 64 -26 ${122 + capeSway} -36`}
          fill="none"
          stroke="url(#sage-gold)"
          strokeWidth={6}
          strokeLinecap="round"
        />
        {/* Cape drape fold highlights */}
        <path
          d={`M 36 -228 Q 74 -158 ${78 + capeSway * 0.7} -46`}
          fill="none"
          stroke="#b63756"
          strokeWidth={3.5}
          opacity={0.45}
        />
        <path
          d={`M 18 -216 Q 52 -152 ${48 + capeSway * 0.5} -48`}
          fill="none"
          stroke="#3b0815"
          strokeWidth={3.5}
          opacity={0.55}
        />

        {/* Cape front clasp collar */}
        <path
          d="M -46 -228 Q -6 -210 38 -228"
          fill="none"
          stroke="#e3b140"
          strokeWidth={6}
          strokeLinecap="round"
        />
        <circle cx={-46} cy={-228} r={8.5} fill="url(#sage-gold)" stroke="#4f3307" strokeWidth={2.5} />
        <circle cx={38} cy={-228} r={8.5} fill="url(#sage-gold)" stroke="#4f3307" strokeWidth={2.5} />

        {/* Gold chain holding the crown medallion */}
        <path
          d="M -44 -226 Q -28 -190 -12 -186 Q 8 -190 36 -226"
          fill="none"
          stroke="#e8ba4e"
          strokeWidth={3.5}
          strokeDasharray="4 2"
        />

        {/* Ornate Gold Crown Medallion */}
        <g>
          <circle cx={-12} cy={-166} r={27} fill="#4d3307" />
          <circle cx={-12} cy={-166} r={24} fill="url(#sage-gold)" stroke="#fff0aa" strokeWidth={1.8} />
          <circle cx={-12} cy={-166} r={19} fill="none" stroke="#8c5f12" strokeWidth={2} />
          {/* Engraved 3-point royal crown */}
          <path
            d="M -25 -157 L -23 -173 L -16 -165 L -12 -179 L -8 -165 L -1 -173 L 1 -157 Z"
            fill="#5e3a0a"
            stroke="#fff1b8"
            strokeWidth={0.9}
            strokeLinejoin="round"
          />
          <circle cx={-23} cy={-175} r={2} fill="#fff3c4" />
          <circle cx={-12} cy={-181} r={2.3} fill="#fff3c4" />
          <circle cx={-1} cy={-175} r={2} fill="#fff3c4" />
          {/* Sweeping shimmer highlight */}
          <g clipPath="url(#medallion-clip)">
            <rect
              x={-36 + glintPos * 46}
              y={-196}
              width={14}
              height={60}
              transform="rotate(22, -12, -166)"
              fill="#ffffff"
              opacity={0.42}
            />
          </g>
        </g>

        {/* Articulated head & neck */}
        <g transform={`translate(-10, -264) rotate(${headTilt})`}>
          {/* Neck ruff feathers */}
          <path
            d="M -42 22 L -50 2 L -36 -26 L 34 -24 L 46 8 L 28 32 Z"
            fill="#1b1f2b"
            stroke="#0b0d13"
            strokeWidth={3}
          />

          {/* Lower articulated beak (lip-sync driven!) */}
          <g transform={`translate(-38, -26) rotate(${-jawAngle})`}>
            <path
              d="M 8 -4 L -68 6 Q -78 9 -62 15 L 10 14 Z"
              fill="#222633"
              stroke="#0a0c12"
              strokeWidth={3}
              strokeLinejoin="round"
            />
            {/* Interior mouth dark + subtle tongue when open */}
            {mouthOpen > 0.12 && (
              <path d="M 4 -2 L -46 4 L 2 8 Z" fill="#6b1d2e" opacity={0.9} />
            )}
          </g>

          {/* Upper beak */}
          <g transform={`translate(-38, -32) rotate(${-upperLift})`}>
            <path
              d="M 10 -18 L -78 -4 Q -98 2 -82 14 Q -46 6 12 4 Z"
              fill="url(#sage-beak)"
              stroke="#0a0c12"
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            {/* Nostril & sheen */}
            <path d="M 2 -11 Q -38 -6 -68 2" fill="none" stroke="#6f7a96" strokeWidth={2.2} opacity={0.55} />
            <ellipse cx={-12} cy={-5} rx={4} ry={2.4} fill="#0e1118" />
          </g>

          {/* Raven head silhouette */}
          <path
            d="M -46 -32
               C -48 -78, -6 -98, 32 -84
               C 58 -72, 62 -36, 48 -10
               C 34 10, -24 12, -46 -32 Z"
            fill="url(#sage-feather-sheen)"
            stroke="#0b0d13"
            strokeWidth={4}
          />
          {/* Subtle crown crest feathers */}
          <path
            d="M 18 -84 L 40 -98 L 32 -76 L 52 -82 L 42 -66"
            fill="#232938"
            stroke="#0b0d13"
            strokeWidth={3}
            strokeLinejoin="round"
          />

          {/* Golden eye with blink & knowing brow */}
          <g transform="translate(-14, -46)">
            <ellipse cx={0} cy={0} rx={15} ry={isBlinking ? 2 : 14} fill="#e8b23a" stroke="#0c0e14" strokeWidth={3} />
            {!isBlinking && (
              <>
                <circle cx={-3} cy={0} r={7.5} fill="#0b0d13" />
                <circle cx={-6} cy={-4} r={3} fill="#fff7d6" />
              </>
            )}
            {/* Expressive brow ridge */}
            <path
              d={isLeaning ? 'M -18 -14 Q -2 -18 18 -6' : 'M -18 -12 Q -2 -20 16 -12'}
              fill="none"
              stroke="#0f121a"
              strokeWidth={5.5}
              strokeLinecap="round"
            />
          </g>
        </g>
      </g>
    </g>
  );
};
