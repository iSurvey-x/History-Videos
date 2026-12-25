/**
 * Allowed asset registry mirroring LIBRARY.md.
 * Update both files together when expanding Stage 2+.
 */

export const PLACES = {
  crypt: {
    id: 'crypt',
    ambientSfx: 'crypt-ambience.wav',
    ambientVolume: 0.14,
  },
};

export const CHARACTERS = {
  sage: {
    id: 'sage',
    speaker: 'SAGE',
    voice: 'Charon',
    defaultStyle: 'dry, wry, calm, knowledgeable storyteller',
    captionColor: '#8a223a',
    captionTextColor: '#ffe7b3',
  },
  monk: {
    id: 'monk',
    speaker: 'MONK',
    voice: 'Puck',
    defaultStyle: 'nervous, strained, slightly frantic and endearing',
    captionColor: '#6f4e37',
    captionTextColor: '#fff3de',
  },
};

export const ACTIONS = {
  'push coffin': {
    id: 'push coffin',
    sfx: 'coffin-scrape.wav',
    sfxVolume: 0.55,
    sfxOffsetSec: 0.05,
  },
  'lean in': {
    id: 'lean in',
    sfx: 'whoosh.wav',
    sfxVolume: 0.3,
    sfxOffsetSec: 0.0,
  },
  'title card': {
    id: 'title card',
    sfx: 'title-chime.wav',
    sfxVolume: 0.42,
    sfxOffsetSec: 0.1,
  },
};

export const FORMAT_SPECS = {
  short: { width: 1080, height: 1920, fps: 30 },
  long: { width: 1920, height: 1080, fps: 30 },
};
