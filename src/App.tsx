import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import './App.css';
import { ChromaBars } from './components/ChromaBars';
import { ChordHistory } from './components/ChordHistory';
import { useChordListener } from './hooks/useChordListener';
import { parseChordRoot } from './lib/notes';

type Mode = 'microphone' | 'file';

function App() {
  const { isActive, source, current, history, error, startMicrophone, startFile, stop } =
    useChordListener();

  const [mode, setMode] = useState<Mode>('microphone');
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (fileUrl) URL.revokeObjectURL(fileUrl);
    };
  }, [fileUrl]);

  const handleModeChange = (next: Mode) => {
    if (isActive) stop();
    setMode(next);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (isActive) stop();
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setFileName(file.name);
    setFileUrl(URL.createObjectURL(file));
  };

  const handlePlayFile = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    await startFile(audio);
    await audio.play();
  };

  const handleAudioEnded = () => {
    stop();
  };

  const rootPitchClass = parseChordRoot(current.chord);
  const confidencePercent = Math.round(current.confidence * 100);

  return (
    <div className="page">
      <header className="header">
        <h1>ChordEar</h1>
        <p className="tagline">Listen to a song — live or from a file — and see the chords as they play.</p>
      </header>

      <main className="card">
        <div className="mode-switch" role="tablist" aria-label="Audio source">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'microphone'}
            className={mode === 'microphone' ? 'active' : ''}
            onClick={() => handleModeChange('microphone')}
          >
            🎤 Microphone
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'file'}
            className={mode === 'file' ? 'active' : ''}
            onClick={() => handleModeChange('file')}
          >
            📁 Audio file
          </button>
        </div>

        <div className="controls">
          {mode === 'microphone' ? (
            <div className="controls-row">
              {!isActive || source !== 'microphone' ? (
                <button type="button" className="primary" onClick={startMicrophone}>
                  Start listening
                </button>
              ) : (
                <button type="button" className="danger" onClick={stop}>
                  Stop
                </button>
              )}
              <p className="hint">Play or sing into your microphone. Your browser will ask for permission.</p>
            </div>
          ) : (
            <div className="controls-row file-controls">
              <label className="file-picker">
                Choose audio file
                <input type="file" accept="audio/*" onChange={handleFileChange} />
              </label>
              {fileName && <span className="file-name">{fileName}</span>}
              {fileUrl && (
                <>
                  <audio ref={audioRef} src={fileUrl} controls onEnded={handleAudioEnded} />
                  {(!isActive || source !== 'file') && (
                    <button type="button" className="primary" onClick={handlePlayFile}>
                      Analyze & play
                    </button>
                  )}
                  {isActive && source === 'file' && (
                    <button type="button" className="danger" onClick={stop}>
                      Stop
                    </button>
                  )}
                </>
              )}
              {!fileUrl && <p className="hint">MP3, WAV, or any format your browser can play.</p>}
            </div>
          )}
        </div>

        {error && <p className="error">{error}</p>}

        <section className="chord-display" aria-live="polite">
          <div className="chord-name">{current.chord === 'N' ? '—' : current.chord}</div>
          <div className="confidence-track">
            <div className="confidence-fill" style={{ width: `${confidencePercent}%` }} />
          </div>
          <span className="confidence-label">
            {current.chord === 'N' ? 'no chord detected' : `${confidencePercent}% match`}
          </span>
        </section>

        <ChromaBars chroma={current.chroma} rootPitchClass={rootPitchClass} />

        <section className="history-section">
          <h2>Recent chords</h2>
          <ChordHistory history={history} />
        </section>
      </main>

      <footer className="footer">
        <p>
          Chords are estimated in your browser from a live chroma (pitch-class) profile matched against
          major, minor, 7th, sus, diminished and augmented chord templates — nothing is uploaded anywhere.
          Works best on music with clear harmonic content (guitar, piano, full-band mixes); expect more
          noise on very dense or heavily distorted mixes.
        </p>
      </footer>
    </div>
  );
}

export default App;
