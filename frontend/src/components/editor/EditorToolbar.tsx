import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ConnectionStatus } from '../../hooks/useDocumentSocket';
import { PresenceBar } from './PresenceBar';
import type { PresenceUser } from '../../types';
import { Button } from '../ui/Button';

interface EditorToolbarProps {
  title: string;
  onTitleChange: (title: string) => void;
  canEdit: boolean;
  wordCount: number;
  charCount: number;
  readTimeMinutes: number;
  connectionStatus: ConnectionStatus;
  isSaving: boolean;
  lastSavedAt: Date | null;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  presenceUsers: PresenceUser[];
  typingNames: string[];
  onOpenShare: () => void;
  onOpenHistory: () => void;
  onManualSave: () => void;
}

const statusCopy: Record<ConnectionStatus, { text: string; dotClass: string }> = {
  connected: { text: 'Live', dotClass: 'bg-success' },
  connecting: { text: 'Connecting…', dotClass: 'bg-warning animate-pulse' },
  reconnecting: { text: 'Reconnecting…', dotClass: 'bg-warning animate-pulse' },
  disconnected: { text: 'Offline', dotClass: 'bg-danger' },
};

export const EditorToolbar = ({
  title,
  onTitleChange,
  canEdit,
  wordCount,
  charCount,
  readTimeMinutes,
  connectionStatus,
  isSaving,
  lastSavedAt,
  isFullscreen,
  onToggleFullscreen,
  presenceUsers,
  typingNames,
  onOpenShare,
  onOpenHistory,
  onManualSave,
}: EditorToolbarProps) => {
  const navigate = useNavigate();
  const [localTitle, setLocalTitle] = useState(title);
  const status = statusCopy[connectionStatus];

  return (
    <div className="flex flex-col gap-2 border-b border-border-light dark:border-border-dark bg-white dark:bg-surface-dark px-5 py-3">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {!isFullscreen && (
            <button
              onClick={() => navigate('/dashboard')}
              className="rounded-md p-1.5 text-muted-light dark:text-muted-dark hover:bg-surface-hover-light dark:hover:bg-surface-hover-dark flex-shrink-0"
              aria-label="Back to dashboard"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
          <input
            value={localTitle}
            disabled={!canEdit}
            onChange={(e) => setLocalTitle(e.target.value)}
            onBlur={() => localTitle.trim() && onTitleChange(localTitle.trim())}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            className="min-w-0 flex-1 truncate bg-transparent font-display text-lg font-semibold text-ink-light dark:text-ink-dark focus:outline-none disabled:cursor-default"
          />
        </div>

        <div className="flex flex-shrink-0 items-center gap-2">
          <div className="hidden items-center gap-1.5 text-xs text-muted-light dark:text-muted-dark sm:flex">
            <span className={`h-2 w-2 rounded-full ${status.dotClass}`} />
            {status.text}
          </div>

          <PresenceBar users={presenceUsers} typingNames={typingNames} />

          <Button variant="secondary" size="sm" onClick={onOpenHistory}>
            History
          </Button>
          <Button variant="secondary" size="sm" onClick={onOpenShare}>
            Share
          </Button>
          {canEdit && (
            <Button size="sm" onClick={onManualSave} isLoading={isSaving}>
              Save
            </Button>
          )}
          <button
            onClick={onToggleFullscreen}
            className="rounded-md p-1.5 text-muted-light dark:text-muted-dark hover:bg-surface-hover-light dark:hover:bg-surface-hover-dark"
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                <path
                  d="M9 3v4a2 2 0 01-2 2H3M21 9h-4a2 2 0 01-2-2V3M3 15h4a2 2 0 012 2v4M15 21v-4a2 2 0 012-2h4"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                <path
                  d="M3 9V5a2 2 0 012-2h4M21 9V5a2 2 0 00-2-2h-4M3 15v4a2 2 0 002 2h4M21 15v4a2 2 0 01-2 2h-4"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-4 text-xs text-muted-light dark:text-muted-dark">
        <span>{wordCount} words</span>
        <span>{charCount} characters</span>
        <span>{readTimeMinutes} min read</span>
        {isSaving ? (
          <span className="text-brand-600">Saving…</span>
        ) : (
          lastSavedAt && <span>Saved {lastSavedAt.toLocaleTimeString()}</span>
        )}
      </div>
    </div>
  );
};
