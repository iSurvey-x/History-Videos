import React from 'react';
import { Composition } from 'remotion';
import { HistoryVideo } from './Video';
import type { RenderPayload } from '../lib/types';

const DEFAULT_SHORT_PAYLOAD: RenderPayload = {
  title: 'Pull Up a Coffin',
  format: 'short',
  fps: 30,
  width: 1080,
  height: 1920,
  durationSec: 6,
  durationInFrames: 180,
  audioFile: '',
  lines: [
    {
      index: 0,
      speaker: 'MONK',
      speakerId: 'monk',
      text: "It won't FIT!",
      place: 'crypt',
      who: ['monk'],
      action: 'push coffin',
      startSec: 0,
      endSec: 1.8,
      words: [
        { word: 'It', startSec: 0.1, endSec: 0.4 },
        { word: "won't", startSec: 0.4, endSec: 0.9 },
        { word: 'FIT!', startSec: 0.9, endSec: 1.6 },
      ],
    },
    {
      index: 1,
      speaker: 'SAGE',
      speakerId: 'sage',
      text: 'Push harder.',
      place: 'crypt',
      who: ['sage'],
      action: 'lean in',
      startSec: 1.8,
      endSec: 3.3,
      words: [
        { word: 'Push', startSec: 1.9, endSec: 2.4 },
        { word: 'harder.', startSec: 2.4, endSec: 3.1 },
      ],
    },
    {
      index: 2,
      speaker: 'SAGE',
      speakerId: 'sage',
      text: 'Caw. Pull up a coffin.',
      place: 'crypt',
      who: ['sage'],
      action: 'title card',
      startSec: 3.3,
      endSec: 5.0,
      words: [
        { word: 'Caw.', startSec: 3.4, endSec: 3.8 },
        { word: 'Pull', startSec: 3.9, endSec: 4.15 },
        { word: 'up', startSec: 4.15, endSec: 4.35 },
        { word: 'a', startSec: 4.35, endSec: 4.5 },
        { word: 'coffin.', startSec: 4.5, endSec: 4.9 },
      ],
    },
  ],
  lipSync: new Array(180).fill(0).map((_, i) => (i > 5 && i < 145 ? Math.abs(Math.sin(i * 0.45)) * 0.8 : 0)),
  activeSpeaker: new Array(180).fill('sage').map((_, i) => (i < 54 ? 'monk' : i < 150 ? 'sage' : null)),
  sfx: [],
};

const DEFAULT_LONG_PAYLOAD: RenderPayload = {
  ...DEFAULT_SHORT_PAYLOAD,
  format: 'long',
  width: 1920,
  height: 1080,
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="ShortVideo"
        component={HistoryVideo}
        durationInFrames={180}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ payload: DEFAULT_SHORT_PAYLOAD }}
        calculateMetadata={({ props }) => ({
          durationInFrames: Math.max(1, props.payload.durationInFrames),
          fps: props.payload.fps,
          width: props.payload.width,
          height: props.payload.height,
        })}
      />
      <Composition
        id="LongVideo"
        component={HistoryVideo}
        durationInFrames={180}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ payload: DEFAULT_LONG_PAYLOAD }}
        calculateMetadata={({ props }) => ({
          durationInFrames: Math.max(1, props.payload.durationInFrames),
          fps: props.payload.fps,
          width: props.payload.width,
          height: props.payload.height,
        })}
      />
    </>
  );
};
