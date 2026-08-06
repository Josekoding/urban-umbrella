import { CHORD_TEMPLATES } from './chordTemplates';

export interface ChordMatch {
  /** The best-fit chord name, or "N" if the signal is too quiet/ambiguous to call a chord. */
  chord: string;
  /** Cosine similarity of the winning template, 0-1. */
  confidence: number;
  /** Smoothed 12-bin chroma vector this match was computed from. */
  chroma: Float32Array;
}

function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot; // both vectors are pre-normalized, so the dot product is the cosine similarity
}

export interface ChordDetectorOptions {
  /** How many recent chroma frames to average before matching, to smooth out transients. */
  smoothingWindow?: number;
  /** Minimum signal energy (post-normalization input) below which we report "N" (no chord). */
  silenceThreshold?: number;
  /** Minimum cosine similarity to call a chord at all, otherwise "N". */
  confidenceThreshold?: number;
  /** How many consecutive raw frames must agree before the displayed chord switches. */
  hysteresisFrames?: number;
}

const NO_CHORD = 'N';

/**
 * Stateful chord estimator: feed it chroma vectors + an energy reading frame by frame
 * (e.g. once per animation frame while analysing live/streamed audio) and it maintains
 * a stabilized "currently sounding" chord using windowed averaging plus a run-length
 * hysteresis, so the label doesn't flicker between neighboring chords on every frame.
 */
export class ChordDetector {
  private readonly smoothingWindow: number;
  private readonly silenceThreshold: number;
  private readonly confidenceThreshold: number;
  private readonly hysteresisFrames: number;

  private chromaBuffer: Float32Array[] = [];
  private stableChord = NO_CHORD;
  private pendingChord = NO_CHORD;
  private pendingCount = 0;

  constructor(options: ChordDetectorOptions = {}) {
    this.smoothingWindow = options.smoothingWindow ?? 10;
    this.silenceThreshold = options.silenceThreshold ?? 0.0005;
    this.confidenceThreshold = options.confidenceThreshold ?? 0.55;
    this.hysteresisFrames = options.hysteresisFrames ?? 4;
  }

  reset(): void {
    this.chromaBuffer = [];
    this.stableChord = NO_CHORD;
    this.pendingChord = NO_CHORD;
    this.pendingCount = 0;
  }

  /** Feed one analysis frame. Returns the current stabilized best guess. */
  pushFrame(chroma: Float32Array, energy: number): ChordMatch {
    this.chromaBuffer.push(chroma);
    if (this.chromaBuffer.length > this.smoothingWindow) this.chromaBuffer.shift();

    const averaged = new Float32Array(12);
    for (const frame of this.chromaBuffer) {
      for (let i = 0; i < 12; i++) averaged[i] += frame[i];
    }
    const norm = Math.hypot(...averaged);
    if (norm > 0) {
      for (let i = 0; i < 12; i++) averaged[i] /= norm;
    }

    if (energy < this.silenceThreshold) {
      this.pendingChord = NO_CHORD;
      this.pendingCount = 0;
      this.stableChord = NO_CHORD;
      return { chord: NO_CHORD, confidence: 0, chroma: averaged };
    }

    let bestName = NO_CHORD;
    let bestScore = -Infinity;
    for (const template of CHORD_TEMPLATES) {
      const score = cosineSimilarity(averaged, template.vector);
      if (score > bestScore) {
        bestScore = score;
        bestName = template.name;
      }
    }

    const raw = bestScore >= this.confidenceThreshold ? bestName : NO_CHORD;

    if (raw === this.pendingChord) {
      this.pendingCount++;
    } else {
      this.pendingChord = raw;
      this.pendingCount = 1;
    }
    if (this.pendingCount >= this.hysteresisFrames) {
      this.stableChord = this.pendingChord;
    }

    return {
      chord: this.stableChord,
      confidence: Math.max(0, bestScore),
      chroma: averaged,
    };
  }
}
