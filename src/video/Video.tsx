import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { RenderPayload, TimedLine } from '../lib/types';
import { Crypt } from './components/places/Crypt';
import { Sage } from './components/characters/Sage';
import { Monk } from './components/characters/Monk';
import { Coffin } from './components/props/Coffin';
import { Captions } from './components/Captions';
import { TitleCard } from './components/TitleCard';

export type VideoProps = {
  payload: RenderPayload;
};

function getActiveLine(lines: TimedLine[], currentSec: number): TimedLine | null {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (currentSec >= line.startSec && currentSec <= line.endSec) {
      return line;
    }
  }
  // Keep showing the final line's scene during tail hold
  const last = lines[lines.length - 1];
  if (last && currentSec > last.endSec) {
    return last;
  }
  // Before line 0 starts, show line 0's scene without caption
  return lines[0] || null;
}

function getCaptionLine(lines: TimedLine[], currentSec: number): TimedLine | null {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (currentSec >= line.startSec - 0.05 && currentSec <= line.endSec + 0.12) {
      return line;
    }
  }
  return null;
}

export const HistoryVideo: React.FC<VideoProps> = ({ payload }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const currentSec = frame / fps;
  const isPortrait = height > width;

  const sceneLine = getActiveLine(payload.lines, currentSec);
  const captionLine = getCaptionLine(payload.lines, currentSec);

  const lineStartFrame = sceneLine ? Math.floor(sceneLine.startSec * fps) : 0;
  const localFrame = Math.max(0, frame - lineStartFrame);

  const action = sceneLine?.action || 'idle';
  const who = sceneLine?.who || ['sage'];
  const showSage = who.includes('sage');
  const showMonk = who.includes('monk');
  const showCoffin = action === 'push coffin';

  const rawLip = payload.lipSync[Math.min(frame, payload.lipSync.length - 1)] || 0;
  const activeSpeaker = payload.activeSpeaker[Math.min(frame, payload.activeSpeaker.length - 1)];

  const sageMouth = activeSpeaker === 'sage' ? rawLip : 0;
  const monkMouth = activeSpeaker === 'monk' ? rawLip : 0;

  // Dynamic camera motion per action
  let camScale = 1.0;
  let camX = 0;
  let camY = 0;

  if (action === 'push coffin') {
    const pushPulse = Math.sin(currentSec * 14);
    camScale = interpolate(localFrame, [0, 30], [1.02, 1.06], { extrapolateRight: 'clamp' });
    camX = pushPulse * 4.5;
    camY = Math.abs(pushPulse) * 2.5;
  } else if (action === 'lean in') {
    camScale = interpolate(localFrame, [0, 22], [1.04, 1.15], { extrapolateRight: 'clamp' });
    camY = interpolate(localFrame, [0, 22], [12, 28], { extrapolateRight: 'clamp' });
  } else if (action === 'title card') {
    camScale = interpolate(localFrame, [0, 30], [1.08, 1.0], { extrapolateRight: 'clamp' });
    camY = interpolate(localFrame, [0, 30], [18, 0], { extrapolateRight: 'clamp' });
  }

  // Stage coordinates responsive to vertical (short) vs landscape (long)
  const floorY = isPortrait ? height * 0.72 : height * 0.79;
  const bothOnStage = showSage && showMonk;

  const monkX = bothOnStage
    ? isPortrait
      ? width * 0.28
      : width * 0.34
    : action === 'push coffin'
      ? isPortrait
        ? width * 0.28
        : width * 0.35
      : width * 0.5;
  const monkScale = isPortrait ? 1.55 : 1.32;

  const coffinX = isPortrait ? width * 0.67 : width * 0.6;
  const coffinScale = isPortrait ? 1.18 : 1.1;

  const sageX = bothOnStage
    ? isPortrait
      ? width * 0.72
      : width * 0.68
    : width * 0.51;
  const sageY = action === 'title card' ? floorY + (isPortrait ? 40 : 12) : floorY;
  const sageScale =
    action === 'lean in'
      ? isPortrait
        ? 2.25
        : 1.85
      : action === 'title card'
        ? isPortrait
          ? 2.05
          : 1.72
        : isPortrait
          ? 1.9
          : 1.58;

  // Brief fade in / fade out at video edges
  const fadeIn = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: 'clamp' });
  const fadeOut = interpolate(
    frame,
    [payload.durationInFrames - 12, payload.durationInFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const masterOpacity = Math.min(fadeIn, fadeOut);

  // Subtle scene cut flash when switching lines
  const cutFlash =
    sceneLine && sceneLine.index > 0 && localFrame < 4
      ? interpolate(localFrame, [0, 4], [0.16, 0], { extrapolateRight: 'clamp' })
      : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#0a0d16' }}>
      <AbsoluteFill style={{ opacity: masterOpacity }}>
        {/* Camera container */}
        <AbsoluteFill
          style={{
            transform: `translate(${camX}px, ${camY}px) scale(${camScale})`,
            transformOrigin: '50% 60%',
          }}
        >
          {/* Layered SVG place backdrop */}
          <Crypt frame={frame} width={width} height={height} fps={fps} />

          {/* Character & prop SVG stage */}
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{ position: 'absolute', inset: 0, display: 'block' }}
          >
            {showCoffin && (
              <Coffin
                x={coffinX}
                y={floorY + 12}
                scale={coffinScale}
                pushIntensity={1}
                frame={frame}
                fps={fps}
              />
            )}

            {showMonk && (
              <Monk
                x={monkX}
                y={floorY}
                scale={monkScale}
                mouthOpen={monkMouth}
                action={action}
                frame={frame}
                fps={fps}
              />
            )}

            {showSage && (
              <Sage
                x={sageX}
                y={sageY}
                scale={sageScale}
                mouthOpen={sageMouth}
                action={action}
                frame={frame}
                fps={fps}
                facing={bothOnStage ? 'left' : 'left'}
              />
            )}
          </svg>
        </AbsoluteFill>

        {/* Ornate Title Card overlay */}
        {action === 'title card' && (
          <TitleCard
            title={payload.title}
            localFrame={localFrame}
            fps={fps}
            width={width}
            height={height}
          />
        )}

        {/* Word-by-word synced captions */}
        <Captions line={captionLine} currentSec={currentSec} width={width} height={height} />

        {/* Subtle editorial cut flash */}
        {cutFlash > 0 && (
          <AbsoluteFill style={{ backgroundColor: '#ffdfb0', opacity: cutFlash, pointerEvents: 'none' }} />
        )}
      </AbsoluteFill>

      {/* Main Gemini 3.8 Flash TTS Voice Track */}
      {payload.audioFile && <Audio src={staticFile(payload.audioFile)} volume={1.0} />}

      {/* CC0 Sound Effects & Ambient Bed */}
      {payload.sfx.map((cue, idx) => {
        const fromFrame = Math.max(0, Math.round(cue.startSec * fps));
        return (
          <Sequence key={`${cue.file}-${idx}`} from={fromFrame}>
            <Audio src={staticFile(`sfx/${cue.file}`)} volume={cue.volume} loop={Boolean(cue.loop)} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
