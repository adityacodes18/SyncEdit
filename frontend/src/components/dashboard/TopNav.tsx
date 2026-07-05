import { useTheme } from '../../context/ThemeContext';

interface TopNavProps {
  search: string;
  onSearchChange: (value: string) => void;
}

export const TopNav = ({ search, onSearchChange }: TopNavProps) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="flex items-center gap-4 border-b border-border-light dark:border-border-dark bg-white dark:bg-surface-dark px-6 py-4">
      <div className="relative flex-1 max-w-md">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-light dark:text-muted-dark"
        >
          <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
          <path d="M21 21l-4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search documents…"
          className="w-full rounded-lg border border-border-light dark:border-border-dark bg-bg-light dark:bg-bg-dark py-2 pl-9 pr-3 text-sm text-ink-light dark:text-ink-dark placeholder:text-muted-light dark:placeholder:text-muted-dark focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <button
        onClick={toggleTheme}
        aria-label="Toggle dark mode"
        className="rounded-lg border border-border-light dark:border-border-dark p-2 text-muted-light dark:text-muted-dark hover:bg-surface-hover-light dark:hover:bg-surface-hover-dark"
      >
        {theme === 'dark' ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.8" />
            <path
              d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M21 12.8A9 9 0 1111.2 3 7 7 0 0021 12.8z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>
    </header>
  );
};
