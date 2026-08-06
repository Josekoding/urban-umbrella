export const NOTE_NAMES = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
] as const;

export type PitchClass = number; // 0-11, 0 = C

/** Nearest pitch class (0-11) for a frequency in Hz, using A4 = 440Hz as reference. */
export function frequencyToPitchClass(frequencyHz: number): PitchClass {
  const midi = 69 + 12 * Math.log2(frequencyHz / 440);
  const rounded = Math.round(midi);
  return ((rounded % 12) + 12) % 12;
}

/** Extracts the root pitch class from a chord label like "C#m7", or null for "N" (no chord). */
export function parseChordRoot(chordName: string): PitchClass | null {
  if (chordName === 'N') return null;
  const root = chordName[1] === '#' ? chordName.slice(0, 2) : chordName.slice(0, 1);
  const index = NOTE_NAMES.indexOf(root as (typeof NOTE_NAMES)[number]);
  return index === -1 ? null : index;
}
