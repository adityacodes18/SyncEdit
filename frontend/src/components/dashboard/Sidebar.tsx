import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../ui/Avatar';

export const Sidebar = () => {
  const { user, logout } = useAuth();

  return (
    <aside className="hidden md:flex w-60 flex-shrink-0 flex-col border-r border-border-light dark:border-border-dark bg-white dark:bg-surface-dark px-4 py-5">
      <div className="flex items-center gap-2 px-2 mb-8">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M4 12c2-4 6-6 8-6s6 2 8 6c-2 4-6 6-8 6s-6-2-8-6z"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <circle cx="12" cy="12" r="2.4" fill="currentColor" />
          </svg>
        </div>
        <span className="font-display text-lg font-bold text-ink-light dark:text-ink-dark">
          SyncEdit
        </span>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        <div className="flex items-center gap-2.5 rounded-lg bg-brand-50 dark:bg-surface-hover-dark px-3 py-2 text-sm font-medium text-brand-700 dark:text-brand-300">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
          </svg>
          All documents
        </div>
      </nav>

      <div className="mt-auto flex items-center gap-2.5 rounded-lg px-2 py-2">
        <Avatar name={user?.name ?? ''} avatar={user?.avatar} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink-light dark:text-ink-dark">{user?.name}</p>
          <p className="truncate text-xs text-muted-light dark:text-muted-dark">{user?.email}</p>
        </div>
        <button
          onClick={() => void logout()}
          title="Log out"
          className="rounded-md p-1.5 text-muted-light dark:text-muted-dark hover:bg-surface-hover-light dark:hover:bg-surface-hover-dark"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </aside>
  );
};
