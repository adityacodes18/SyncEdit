import type { ReactNode } from 'react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export const AuthLayout = ({ title, subtitle, children }: AuthLayoutProps) => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-light dark:bg-bg-dark px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 12c2-4 6-6 8-6s6 2 8 6c-2 4-6 6-8 6s-6-2-8-6z"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <circle cx="12" cy="12" r="2.4" fill="currentColor" />
            </svg>
          </div>
          <h1 className="font-display text-xl font-bold text-ink-light dark:text-ink-dark">{title}</h1>
          <p className="text-sm text-muted-light dark:text-muted-dark">{subtitle}</p>
        </div>

        <div className="rounded-2xl border border-border-light dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
          {children}
        </div>
      </div>
    </div>
  );
};
