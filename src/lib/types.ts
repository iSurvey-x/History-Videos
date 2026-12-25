export type VideoFormat = 'short' | 'long';

export interface ScriptLine {
  index: number;
  speaker: 'SAGE' | 'MONK';
  speakerId: string;
  text: string;
  place: string;
  who: string[];
  action: string;
}

export interface ParsedScript {
  title: string;
  format: VideoFormat;
  lines: ScriptLine[];
  sourcePath: string;
}

export interface CaptionWord {
  word: string;
  startSec: number;
  endSec: number;
}

export interface TimedLine extends ScriptLine {
  startSec: number;
  endSec: number;
  words: CaptionWord[];
}

export interface SfxEvent {
  file: string;
  startSec: number;
  volume: number;
  loop?: boolean;
}

export interface RenderPayload {
  title: string;
  format: VideoFormat;
  fps: number;
  width: number;
  height: number;
  durationSec: number;
  durationInFrames: number;
  audioFile: string;
  lines: TimedLine[];
  /** Per-frame normalized RMS energy (0..1) of the voice track at `fps`. */
  lipSync: number[];
  /** Per-frame active speaker ('sage' | 'monk' | null) derived from timed lines. */
  activeSpeaker: (string | null)[];
  sfx: SfxEvent[];
}
