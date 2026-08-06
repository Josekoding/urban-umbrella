interface ChordHistoryProps {
  history: string[];
}

export function ChordHistory({ history }: ChordHistoryProps) {
  if (history.length === 0) {
    return <p className="chord-history-empty">Detected chords will appear here as they play.</p>;
  }

  return (
    <ol className="chord-history">
      {history.map((chord, index) => (
        <li key={`${chord}-${index}`} className={index === history.length - 1 ? 'current' : undefined}>
          {chord}
        </li>
      ))}
    </ol>
  );
}
