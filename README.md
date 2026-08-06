# ChordEar

A browser-based app that listens to a song — live from your microphone or from an
uploaded audio file — and shows you the chords as they play. Everything runs
client-side; nothing is uploaded anywhere.

## Running it

```sh
npm install
npm run dev
```

Then open the printed local URL. Pick **Microphone** to listen live (your browser
will ask for mic permission), or **Audio file** to load a song from disk and play
it back with chords overlaid.

## How chord detection works

There's no server and no machine-learning model download — detection is a classic
music-information-retrieval technique implemented directly on top of the Web Audio
API:

1. **Spectrum** — an `AnalyserNode` gives us an FFT of the current audio, live from
   the microphone or from an `<audio>` element (`src/lib/audioEngine.ts`).
2. **Chroma** — every FFT bin between ~60 Hz and ~2 kHz is folded into one of 12
   pitch classes (C, C#, D, …) regardless of octave, producing a 12-bin "chroma"
   vector that describes which notes are currently sounding (`src/lib/chroma.ts`).
3. **Template matching** — that vector is compared, via cosine similarity, against
   108 chord templates (12 roots × major/minor/7th/maj7/min7/dim/aug/sus2/sus4)
   built from their theoretical note content (`src/lib/chordTemplates.ts`,
   `src/lib/chordDetector.ts`). The best-scoring template above a confidence
   threshold is the detected chord.
4. **Smoothing** — raw per-frame guesses flicker, so the detector averages chroma
   over a short rolling window and only switches the displayed chord once a new
   guess wins several frames in a row (hysteresis).

This works well on music with clear harmonic content — solo guitar/piano, or a
full-band mix where the chord tones are prominent. Dense, heavily distorted, or
percussion-only passages will be noisier, since the technique has no notion of
melody vs. harmony or instrument timbre — it only looks at "which pitches are
present right now."

## Project structure

```
src/
  lib/
    notes.ts           note name / pitch-class helpers
    chroma.ts           FFT -> 12-bin chroma vector
    chordTemplates.ts   chord name -> theoretical chroma template
    chordDetector.ts    template matching + temporal smoothing
    audioEngine.ts       Web Audio graph (mic or file source -> analyser)
  hooks/
    useChordListener.ts React hook tying the engine + detector together
  components/
    ChromaBars.tsx       live 12-note bar visualizer
    ChordHistory.tsx     recently detected chords
  App.tsx                UI: source picker, chord readout, controls
```

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — type-check and build for production
- `npm run lint` — run oxlint
