import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioEngine, type AudioSourceKind } from '../lib/audioEngine';
import { computeChroma } from '../lib/chroma';
import { ChordDetector, type ChordMatch } from '../lib/chordDetector';

const IDLE_MATCH: ChordMatch = { chord: 'N', confidence: 0, chroma: new Float32Array(12) };
const MAX_HISTORY = 24;

export interface ChordListenerState {
  isActive: boolean;
  source: AudioSourceKind | null;
  current: ChordMatch;
  history: string[];
  error: string | null;
  startMicrophone: () => Promise<void>;
  startFile: (element: HTMLAudioElement) => Promise<void>;
  stop: () => void;
}

export function useChordListener(): ChordListenerState {
  const engineRef = useRef<AudioEngine>(new AudioEngine());
  const detectorRef = useRef<ChordDetector>(new ChordDetector());
  const rafRef = useRef<number | null>(null);
  const lastChordRef = useRef('N');

  const [isActive, setIsActive] = useState(false);
  const [source, setSource] = useState<AudioSourceKind | null>(null);
  const [current, setCurrent] = useState<ChordMatch>(IDLE_MATCH);
  const [history, setHistory] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const tick = useCallback(() => {
    const engine = engineRef.current;
    const freqData = engine.getFrequencyData();
    if (freqData.length > 0) {
      const { chroma, energy } = computeChroma(freqData, {
        sampleRate: engine.sampleRate,
        fftSize: engine.fftSize,
      });
      const match = detectorRef.current.pushFrame(chroma, energy);
      setCurrent(match);
      if (match.chord !== lastChordRef.current) {
        lastChordRef.current = match.chord;
        if (match.chord !== 'N') {
          setHistory((prev) => [...prev.slice(-(MAX_HISTORY - 1)), match.chord]);
        }
      }
    }
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const beginLoop = useCallback(() => {
    if (rafRef.current == null) {
      rafRef.current = requestAnimationFrame(tick);
    }
  }, [tick]);

  const startMicrophone = useCallback(async () => {
    setError(null);
    try {
      await engineRef.current.useMicrophone();
      detectorRef.current.reset();
      lastChordRef.current = 'N';
      setHistory([]);
      setSource('microphone');
      setIsActive(true);
      beginLoop();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not access the microphone.');
    }
  }, [beginLoop]);

  const startFile = useCallback(
    async (element: HTMLAudioElement) => {
      setError(null);
      try {
        await engineRef.current.useAudioElement(element);
        detectorRef.current.reset();
        lastChordRef.current = 'N';
        setHistory([]);
        setSource('file');
        setIsActive(true);
        beginLoop();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not play that audio file.');
      }
    },
    [beginLoop],
  );

  const stop = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    engineRef.current.stop();
    detectorRef.current.reset();
    lastChordRef.current = 'N';
    setIsActive(false);
    setSource(null);
    setCurrent(IDLE_MATCH);
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      void engine.close();
    };
  }, []);

  return { isActive, source, current, history, error, startMicrophone, startFile, stop };
}
