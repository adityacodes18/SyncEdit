import { diffLines } from 'diff';

interface DiffViewProps {
  before: string;
  after: string;
}

export const DiffView = ({ before, after }: DiffViewProps) => {
  const parts = diffLines(before, after);

  return (
    <pre className="max-h-96 overflow-auto rounded-lg border border-border-light dark:border-border-dark bg-bg-light dark:bg-bg-dark p-3 font-mono text-xs leading-relaxed">
      {parts.map((part, idx) => (
        <div
          key={idx}
          className={
            part.added
              ? 'bg-green-100 dark:bg-green-950/40 text-green-800 dark:text-green-300'
              : part.removed
              ? 'bg-red-100 dark:bg-red-950/40 text-red-800 dark:text-red-300 line-through'
              : 'text-ink-light dark:text-ink-dark'
          }
        >
          {part.value.split('\n').filter((line, i, arr) => !(i === arr.length - 1 && line === '')).map((line, lineIdx) => (
            <div key={lineIdx} className="whitespace-pre-wrap px-1">
              {part.added ? '+ ' : part.removed ? '- ' : '  '}
              {line || ' '}
            </div>
          ))}
        </div>
      ))}
    </pre>
  );
};
