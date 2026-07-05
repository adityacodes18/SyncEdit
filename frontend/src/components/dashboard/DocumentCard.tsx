import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import type { DocumentSummary } from '../../types';
import { Avatar } from '../ui/Avatar';

interface DocumentCardProps {
  document: DocumentSummary;
  onRename: (id: string, title: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export const DocumentCard = ({ document, onRename, onDuplicate, onDelete }: DocumentCardProps) => {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [title, setTitle] = useState(document.title);

  const commitRename = () => {
    setIsRenaming(false);
    const trimmed = title.trim();
    if (trimmed && trimmed !== document.title) {
      onRename(document.id, trimmed);
    } else {
      setTitle(document.title);
    }
  };

  return (
    <div
      onClick={() => !isRenaming && navigate(`/editor/${document.id}`)}
      className="group relative flex cursor-pointer flex-col gap-3 rounded-2xl border border-border-light dark:border-border-dark bg-white dark:bg-surface-dark p-5 transition-shadow hover:shadow-md"
    >
      <div className="flex items-start justify-between">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 dark:bg-surface-hover-dark text-brand-600 font-display font-bold">
          {document.title.trim()[0]?.toUpperCase() || 'U'}
        </div>

        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((prev) => !prev);
            }}
            className="rounded-md p-1 text-muted-light dark:text-muted-dark opacity-0 group-hover:opacity-100 hover:bg-surface-hover-light dark:hover:bg-surface-hover-dark focus:opacity-100"
            aria-label="Document options"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="5" r="1.6" />
              <circle cx="12" cy="12" r="1.6" />
              <circle cx="12" cy="19" r="1.6" />
            </svg>
          </button>

          {menuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-8 z-10 w-44 rounded-lg border border-border-light dark:border-border-dark bg-white dark:bg-surface-dark py-1 shadow-lg animate-fade-in"
            >
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setIsRenaming(true);
                }}
                className="block w-full px-3 py-2 text-left text-sm text-ink-light dark:text-ink-dark hover:bg-surface-hover-light dark:hover:bg-surface-hover-dark"
              >
                Rename
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onDuplicate(document.id);
                }}
                className="block w-full px-3 py-2 text-left text-sm text-ink-light dark:text-ink-dark hover:bg-surface-hover-light dark:hover:bg-surface-hover-dark"
              >
                Duplicate
              </button>
              {document.permission === 'OWNER' && (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(document.id);
                  }}
                  className="block w-full px-3 py-2 text-left text-sm text-danger hover:bg-surface-hover-light dark:hover:bg-surface-hover-dark"
                >
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {isRenaming ? (
        <input
          autoFocus
          value={title}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={commitRename}
          onKeyDown={(e) => e.key === 'Enter' && commitRename()}
          className="rounded-md border border-brand-500 bg-transparent px-2 py-1 text-sm font-semibold text-ink-light dark:text-ink-dark focus:outline-none"
        />
      ) : (
        <h3 className="truncate font-display font-semibold text-ink-light dark:text-ink-dark">
          {document.title}
        </h3>
      )}

      <p className="text-xs text-muted-light dark:text-muted-dark">
        Edited {formatDistanceToNow(new Date(document.updatedAt), { addSuffix: true })}
      </p>

      <div className="mt-auto flex items-center justify-between pt-2">
        <span
          className={
            document.permission === 'OWNER'
              ? 'rounded-full bg-brand-50 dark:bg-surface-hover-dark px-2 py-0.5 text-[11px] font-medium text-brand-700 dark:text-brand-300'
              : 'rounded-full bg-surface-hover-light dark:bg-surface-hover-dark px-2 py-0.5 text-[11px] font-medium text-muted-light dark:text-muted-dark'
          }
        >
          {document.permission === 'OWNER' ? 'Owner' : document.permission === 'EDITOR' ? 'Editor' : 'Viewer'}
        </span>

        <div className="flex items-center gap-1.5 text-muted-light dark:text-muted-dark">
          <Avatar name={document.owner.name} avatar={document.owner.avatar} size="xs" />
          {document.collaboratorCount > 0 && (
            <span className="text-xs">+{document.collaboratorCount}</span>
          )}
        </div>
      </div>
    </div>
  );
};
