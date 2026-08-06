import { frequencyToPitchClass } from './notes';

export interface ChromaOptions {
  sampleRate: number;
  fftSize: number;
  /** Ignore content below this frequency (Hz) — rumble, DC, sub-bass. */
  minFrequency?: number;
  /** Ignore content above this frequency (Hz) — most chord-defining energy lives below this. */
  maxFrequency?: number;
}

const DEFAULT_MIN_FREQ = 60; // just below the low B on a bass
const DEFAULT_MAX_FREQ = 2000; // a few octaves above middle C, covers guitar/piano voicings

/**
 * Folds an FFT magnitude spectrum (in dB, as returned by AnalyserNode.getFloatFrequencyData)
 * into a 12-bin pitch-class ("chroma") vector, summing the linear energy of every bin that
 * falls near each of the 12 semitones regardless of octave. The result is L2-normalized so
 * templates of different overall loudness can still be compared by cosine similarity.
 */
export function computeChroma(
  freqDataDb: Float32Array,
  { sampleRate, fftSize, minFrequency = DEFAULT_MIN_FREQ, maxFrequency = DEFAULT_MAX_FREQ }: ChromaOptions,
): { chroma: Float32Array; energy: number } {
  const chroma = new Float32Array(12);
  const binHz = sampleRate / fftSize;
  const minBin = Math.max(1, Math.floor(minFrequency / binHz));
  const maxBin = Math.min(freqDataDb.length - 1, Math.ceil(maxFrequency / binHz));

  let energy = 0;
  for (let bin = minBin; bin <= maxBin; bin++) {
    const db = freqDataDb[bin];
    if (!Number.isFinite(db)) continue;
    // Convert dB back to a linear amplitude, then square for energy.
    const amplitude = Math.pow(10, db / 20);
    const power = amplitude * amplitude;
    if (power <= 0) continue;
    const freq = bin * binHz;
    const pitchClass = frequencyToPitchClass(freq);
    chroma[pitchClass] += power;
    energy += power;
  }

  const norm = Math.hypot(...chroma);
  if (norm > 0) {
    for (let i = 0; i < 12; i++) chroma[i] /= norm;
  }

  return { chroma, energy };
}
