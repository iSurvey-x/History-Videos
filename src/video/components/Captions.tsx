import React from 'react';
import type { TimedLine } from '../../lib/types';

interface CaptionsProps {
  line: TimedLine | null;
  currentSec: number;
  width: number;
  height: number;
}

const SPEAKER_COLORS: Record<string, { bg: string; text: string; active: string }> = {
  sage: { bg: '#7b1d34', text: '#ffe8b8', active: '#ffd66b' },
  monk: { bg: '#694a34', text: '#fff1d9', active: '#9ed9ff' },
};

export const Captions: React.FC<CaptionsProps> = ({ line, currentSec, width, height }) => {
  if (!line) return null;

  const isPortrait = height > width;
  const theme = SPEAKER_COLORS[line.speakerId] || SPEAKER_COLORS.sage;
  const fontSize = isPortrait ? 52 : 42;

  return (
    <div
      style={{
        position: 'absolute',
        left: isPortrait ? 54 : 160,
        right: isPortrait ? 54 : 160,
        bottom: isPortrait ? 190 : 72,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        pointerEvents: 'none',
      }}
    >
      {/* Speaker pill badge */}
      <div
        style={{
          backgroundColor: theme.bg,
          color: theme.text,
          border: '2px solid rgba(235, 190, 92, 0.75)',
          padding: isPortrait ? '7px 24px' : '5px 20px',
          borderRadius: 999,
          fontSize: isPortrait ? 26 : 22,
          fontWeight: 800,
          letterSpacing: '0.14em',
          fontFamily: 'Georgia, "Times New Roman", serif',
          marginBottom: -14,
          zIndex: 2,
          boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
        }}
      >
        {line.speaker}
      </div>

      {/* Caption panel */}
      <div
        style={{
          background: 'rgba(11, 14, 24, 0.84)',
          border: '2px solid rgba(227, 177, 64, 0.45)',
          borderRadius: 22,
          padding: isPortrait ? '28px 34px 22px' : '22px 32px 18px',
          textAlign: 'center',
          maxWidth: '100%',
          boxShadow: '0 14px 36px rgba(0,0,0,0.55)',
          backdropFilter: 'blur(4px)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: isPortrait ? '10px 14px' : '8px 12px',
            fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
            fontSize,
            fontWeight: 800,
            lineHeight: 1.18,
          }}
        >
          {line.words.map((w, idx) => {
            const isActive = currentSec >= w.startSec - 0.04 && currentSec <= w.endSec + 0.06;
            const isSpoken = currentSec > w.endSec + 0.06;
            return (
              <span
                key={`${line.index}-${idx}`}
                style={{
                  color: isActive ? theme.active : isSpoken ? '#ffffff' : 'rgba(255,255,255,0.6)',
                  transform: isActive ? 'scale(1.08)' : 'scale(1)',
                  display: 'inline-block',
                  textShadow: isActive
                    ? `0 0 18px ${theme.active}66, 0 3px 10px rgba(0,0,0,0.85)`
                    : '0 3px 10px rgba(0,0,0,0.8)',
                  transition: 'color 60ms linear',
                }}
              >
                {w.word}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};
