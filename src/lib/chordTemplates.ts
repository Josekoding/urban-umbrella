import { NOTE_NAMES } from './notes';

export interface ChordTemplate {
  name: string;
  root: number;
  quality: string;
  /** L2-normalized 12-bin chroma weight vector for this chord. */
  vector: Float32Array;
}

// Semitone offsets from the root, and the root's relative emphasis vs. the other chord tones.
const QUALITIES: { suffix: string; intervals: number[] }[] = [
  { suffix: '', intervals: [0, 4, 7] }, // major
  { suffix: 'm', intervals: [0, 3, 7] }, // minor
  { suffix: '7', intervals: [0, 4, 7, 10] }, // dominant 7th
  { suffix: 'maj7', intervals: [0, 4, 7, 11] }, // major 7th
  { suffix: 'm7', intervals: [0, 3, 7, 10] }, // minor 7th
  { suffix: 'dim', intervals: [0, 3, 6] }, // diminished
  { suffix: 'aug', intervals: [0, 4, 8] }, // augmented
  { suffix: 'sus2', intervals: [0, 2, 7] },
  { suffix: 'sus4', intervals: [0, 5, 7] },
];

const ROOT_EMPHASIS = 1.3;

function buildVector(root: number, intervals: number[]): Float32Array {
  const vector = new Float32Array(12);
  for (const interval of intervals) {
    const pitchClass = (root + interval) % 12;
    vector[pitchClass] = interval === 0 ? ROOT_EMPHASIS : 1;
  }
  const norm = Math.hypot(...vector);
  if (norm > 0) {
    for (let i = 0; i < 12; i++) vector[i] /= norm;
  }
  return vector;
}

export const CHORD_TEMPLATES: ChordTemplate[] = (() => {
  const templates: ChordTemplate[] = [];
  for (let root = 0; root < 12; root++) {
    for (const { suffix, intervals } of QUALITIES) {
      templates.push({
        name: `${NOTE_NAMES[root]}${suffix}`,
        root,
        quality: suffix || 'maj',
        vector: buildVector(root, intervals),
      });
    }
  }
  return templates;
})();
