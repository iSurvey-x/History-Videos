import fs from 'node:fs';
import { PLACES, CHARACTERS, ACTIONS } from './library.mjs';

/**
 * Parses a script file with header lines TITLE and FORMAT followed by:
 *   SPEAKER: words [place | who | action]
 *
 * Strictly validates every place, character, and action against src/lib/library.mjs
 * (which mirrors LIBRARY.md). Never modifies the script file.
 */
export function parseScriptFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const rawLines = raw.split(/\r?\n/);

  let title = '';
  let format = '';
  const lines = [];
  const errors = [];

  for (let i = 0; i < rawLines.length; i++) {
    const lineNo = i + 1;
    const trimmed = rawLines[i].trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (!lines.length && /^TITLE\s*:/i.test(trimmed)) {
      title = trimmed.replace(/^TITLE\s*:/i, '').trim();
      continue;
    }
    if (!lines.length && /^FORMAT\s*:/i.test(trimmed)) {
      format = trimmed.replace(/^FORMAT\s*:/i, '').trim().toLowerCase();
      continue;
    }

    const match = trimmed.match(/^([A-Z0-9_]+)\s*:\s*(.+?)\s*\[([^\]]+)\]\s*$/);
    if (!match) {
      errors.push(
        `Line ${lineNo}: invalid syntax. Expected "SPEAKER: words [place | who | action]", got: "${trimmed}"`,
      );
      continue;
    }

    const [, speakerRaw, textRaw, metaRaw] = match;
    const speaker = speakerRaw.toUpperCase();
    const speakerId = speaker.toLowerCase();
    const text = textRaw.trim();
    const parts = metaRaw.split('|').map((s) => s.trim().toLowerCase());

    if (parts.length !== 3) {
      errors.push(
        `Line ${lineNo}: bracket metadata must have 3 pipe-separated fields [place | who | action], got: "[${metaRaw}]"`,
      );
      continue;
    }

    const [place, whoRaw, action] = parts;
    const who = whoRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (!CHARACTERS[speakerId]) {
      errors.push(
        `Line ${lineNo}: unknown speaker "${speaker}". Allowed: ${Object.keys(CHARACTERS).map((c) => c.toUpperCase()).join(', ')}`,
      );
    }
    if (!PLACES[place]) {
      errors.push(
        `Line ${lineNo}: unknown place "${place}". Allowed: ${Object.keys(PLACES).join(', ')}`,
      );
    }
    for (const actor of who) {
      if (!CHARACTERS[actor]) {
        errors.push(
          `Line ${lineNo}: unknown character "${actor}" in [who]. Allowed: ${Object.keys(CHARACTERS).join(', ')}`,
        );
      }
    }
    if (!ACTIONS[action]) {
      errors.push(
        `Line ${lineNo}: unknown action "${action}". Allowed: ${Object.keys(ACTIONS).join(', ')}`,
      );
    }
    if (!text) {
      errors.push(`Line ${lineNo}: empty dialogue text.`);
    }

    lines.push({
      index: lines.length,
      speaker,
      speakerId,
      text,
      place,
      who,
      action,
    });
  }

  if (!title) {
    errors.push('Missing required header line: "TITLE: ..."');
  }
  if (format !== 'short' && format !== 'long') {
    errors.push(`Invalid or missing FORMAT header "${format}". Expected "short" or "long".`);
  }
  if (lines.length === 0) {
    errors.push('Script contains no dialogue lines.');
  }

  if (errors.length > 0) {
    throw new Error(`Script validation failed for ${filePath}:\n- ${errors.join('\n- ')}`);
  }

  return { title, format, lines, sourcePath: filePath };
}
