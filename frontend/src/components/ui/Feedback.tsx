import type { ReactNode } from 'react';

export const Spinner = ({ className }: { className?: string }) => (
  <svg className={className ?? 'h-5 w-5 animate-spin text-brand-600'} viewBox="0 0 24 24" fill="none">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
  </svg>
);

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export const EmptyState = ({ icon, title, description, action }: EmptyStateProps) => (
  <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-light dark:border-border-dark py-20 px-6 text-center">
    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 dark:bg-surface-hover-dark text-brand-600">
      {icon}
    </div>
    <h3 className="font-display font-semibold text-ink-light dark:text-ink-dark">{title}</h3>
    <p className="max-w-sm text-sm text-muted-light dark:text-muted-dark">{description}</p>
    {action}
  </div>
);
