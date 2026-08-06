import { NOTE_NAMES } from '../lib/notes';

interface ChromaBarsProps {
  chroma: Float32Array;
  rootPitchClass: number | null;
}

export function ChromaBars({ chroma, rootPitchClass }: ChromaBarsProps) {
  return (
    <div className="chroma-bars" aria-hidden="true">
      {NOTE_NAMES.map((name, index) => {
        const value = chroma[index] ?? 0;
        const height = Math.max(2, Math.round(value * 100));
        const active = index === rootPitchClass;
        return (
          <div className="chroma-bar-col" key={name}>
            <div className="chroma-bar-track">
              <div
                className={active ? 'chroma-bar-fill active' : 'chroma-bar-fill'}
                style={{ height: `${height}%` }}
              />
            </div>
            <span className="chroma-bar-label">{name}</span>
          </div>
        );
      })}
    </div>
  );
}
