import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { versionsApi } from '../../api/versions';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Feedback';
import { DiffView } from './DiffView';
import type { Version } from '../../types';

interface VersionHistoryPanelProps {
  documentId: string;
  currentContent: string;
  onClose: () => void;
  onRestored: (content: string) => void;
  canEdit: boolean;
}

export const VersionHistoryPanel = ({
  documentId,
  currentContent,
  onClose,
  onRestored,
  canEdit,
}: VersionHistoryPanelProps) => {
  const queryClient = useQueryClient();
  const [selectedForCompare, setSelectedForCompare] = useState<Version[]>([]);

  const { data: versions, isLoading } = useQuery({
    queryKey: ['versions', documentId],
    queryFn: () => versionsApi.history(documentId),
  });

  const restoreMutation = useMutation({
    mutationFn: (versionId: string) => versionsApi.restore(documentId, versionId),
    onSuccess: (doc) => {
      toast.success('Version restored');
      onRestored(doc.content);
      queryClient.invalidateQueries({ queryKey: ['versions', documentId] });
    },
    onError: () => toast.error('Failed to restore version'),
  });

  const toggleCompare = (version: Version) => {
    setSelectedForCompare((prev) => {
      const exists = prev.find((v) => v.id === version.id);
      if (exists) return prev.filter((v) => v.id !== version.id);
      if (prev.length >= 2) return [prev[1], version];
      return [...prev, version];
    });
  };

  return (
    <div className="flex h-full w-80 flex-shrink-0 flex-col border-l border-border-light dark:border-border-dark bg-white dark:bg-surface-dark">
      <div className="flex items-center justify-between border-b border-border-light dark:border-border-dark px-4 py-3">
        <h2 className="font-display text-sm font-semibold text-ink-light dark:text-ink-dark">
          Version history
        </h2>
        <button
          onClick={onClose}
          className="rounded-md p-1 text-muted-light dark:text-muted-dark hover:bg-surface-hover-light dark:hover:bg-surface-hover-dark"
          aria-label="Close version history"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {selectedForCompare.length === 2 && (
        <div className="border-b border-border-light dark:border-border-dark p-4">
          <p className="mb-2 text-xs font-medium text-muted-light dark:text-muted-dark">
            Comparing {format(new Date(selectedForCompare[0].createdAt), 'MMM d, HH:mm')} →{' '}
            {format(new Date(selectedForCompare[1].createdAt), 'MMM d, HH:mm')}
          </p>
          <DiffView before={selectedForCompare[0].content} after={selectedForCompare[1].content} />
          <button
            onClick={() => setSelectedForCompare([])}
            className="mt-2 text-xs font-medium text-brand-600 hover:underline"
          >
            Clear comparison
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {isLoading && (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        )}

        <ol className="relative border-l border-border-light dark:border-border-dark ml-4 py-4">
          {versions?.map((version) => {
            const isSelected = selectedForCompare.some((v) => v.id === version.id);
            const isCurrent = version.content === currentContent;
            return (
              <li key={version.id} className="mb-5 ml-4 last:mb-0">
                <div
                  className={`absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-surface-dark ${
                    isCurrent ? 'bg-brand-600' : 'bg-border-light dark:bg-border-dark'
                  }`}
                />
                <p className="text-xs font-medium text-ink-light dark:text-ink-dark">
                  {format(new Date(version.createdAt), 'MMM d, yyyy · HH:mm')}
                </p>
                {version.label && (
                  <p className="text-xs text-muted-light dark:text-muted-dark">{version.label}</p>
                )}
                <div className="mt-1.5 flex items-center gap-2">
                  <button
                    onClick={() => toggleCompare(version)}
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                      isSelected
                        ? 'border-brand-500 bg-brand-50 dark:bg-surface-hover-dark text-brand-700 dark:text-brand-300'
                        : 'border-border-light dark:border-border-dark text-muted-light dark:text-muted-dark'
                    }`}
                  >
                    {isSelected ? 'Selected' : 'Compare'}
                  </button>
                  {canEdit && !isCurrent && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => restoreMutation.mutate(version.id)}
                      isLoading={restoreMutation.isPending && restoreMutation.variables === version.id}
                      className="!px-2 !py-0.5 text-[11px]"
                    >
                      Restore
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        {!isLoading && versions?.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-muted-light dark:text-muted-dark">
            No versions yet. Saves will appear here.
          </p>
        )}
      </div>
    </div>
  );
};
