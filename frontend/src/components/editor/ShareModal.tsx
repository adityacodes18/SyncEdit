import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Avatar } from '../ui/Avatar';
import { sharingApi } from '../../api/sharing';
import type { DocumentSummary, Permission } from '../../types';
import { useAuth } from '../../context/AuthContext';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: DocumentSummary;
}

export const ShareModal = ({ isOpen, onClose, document }: ShareModalProps) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [permission, setPermission] = useState<'EDITOR' | 'VIEWER'>('EDITOR');

  const collaboratorsQuery = useQuery({
    queryKey: ['collaborators', document.id],
    queryFn: () => sharingApi.list(document.id),
    enabled: isOpen,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['collaborators', document.id] });

  const inviteMutation = useMutation({
    mutationFn: () => sharingApi.invite(document.id, email, permission),
    onSuccess: () => {
      toast.success(`Invited ${email} successfully`);
      setEmail('');
      invalidate();
    },
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Failed to invite collaborator';
      toast.error(message);
    },
  });

  const updatePermissionMutation = useMutation({
    mutationFn: ({ userId, permission: p }: { userId: string; permission: Permission }) =>
      sharingApi.updatePermission(document.id, userId, p),
    onSuccess: () => invalidate(),
    onError: () => toast.error('Failed to update permission'),
  });

  const removeMutation = useMutation({
    mutationFn: (userId: string) => sharingApi.remove(document.id, userId),
    onSuccess: () => {
      toast.success('Collaborator removed');
      invalidate();
    },
    onError: () => toast.error('Failed to remove collaborator'),
  });

  const transferMutation = useMutation({
    mutationFn: (userId: string) => sharingApi.transferOwnership(document.id, userId),
    onSuccess: () => {
      toast.success('Ownership transferred');
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['document', document.id] });
      invalidate();
    },
    onError: () => toast.error('Failed to transfer ownership'),
  });

  const handleInvite = (e: FormEvent) => {
    e.preventDefault();
    if (!email) return;
    inviteMutation.mutate();
  };

  const isOwner = document.permission === 'OWNER';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Share "${document.title}"`}>
      {isOwner && (
        <form onSubmit={handleInvite} className="mb-5 flex items-end gap-2">
          <div className="flex-1">
            <Input
              label="Invite by email"
              type="email"
              placeholder="teammate@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <select
            value={permission}
            onChange={(e) => setPermission(e.target.value as 'EDITOR' | 'VIEWER')}
            className="h-[38px] rounded-lg border border-border-light dark:border-border-dark bg-white dark:bg-surface-dark px-2 text-sm text-ink-light dark:text-ink-dark focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="EDITOR">Editor</option>
            <option value="VIEWER">Viewer</option>
          </select>
          <Button type="submit" isLoading={inviteMutation.isPending}>
            Invite
          </Button>
        </form>
      )}

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between py-2">
          <div className="flex items-center gap-2.5">
            <Avatar name={document.owner.name} avatar={document.owner.avatar} size="sm" />
            <div>
              <p className="text-sm font-medium text-ink-light dark:text-ink-dark">
                {document.owner.name} {document.owner.id === user?.id && '(you)'}
              </p>
              <p className="text-xs text-muted-light dark:text-muted-dark">{document.owner.email}</p>
            </div>
          </div>
          <span className="text-xs font-medium text-muted-light dark:text-muted-dark">Owner</span>
        </div>

        {collaboratorsQuery.data?.map((collaborator) => (
          <div key={collaborator.id} className="flex items-center justify-between py-2">
            <div className="flex items-center gap-2.5">
              <Avatar name={collaborator.user.name} avatar={collaborator.user.avatar} size="sm" />
              <div>
                <p className="text-sm font-medium text-ink-light dark:text-ink-dark">
                  {collaborator.user.name} {collaborator.user.id === user?.id && '(you)'}
                </p>
                <p className="text-xs text-muted-light dark:text-muted-dark">{collaborator.user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isOwner ? (
                <>
                  <select
                    value={collaborator.permission}
                    onChange={(e) =>
                      updatePermissionMutation.mutate({
                        userId: collaborator.userId,
                        permission: e.target.value as Permission,
                      })
                    }
                    className="rounded-md border border-border-light dark:border-border-dark bg-white dark:bg-surface-dark px-2 py-1 text-xs text-ink-light dark:text-ink-dark focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="EDITOR">Editor</option>
                    <option value="VIEWER">Viewer</option>
                  </select>
                  <button
                    onClick={() => {
                      if (window.confirm(`Make ${collaborator.user.name} the owner of this document?`)) {
                        transferMutation.mutate(collaborator.userId);
                      }
                    }}
                    className="text-xs font-medium text-brand-600 hover:underline"
                  >
                    Make owner
                  </button>
                  <button
                    onClick={() => removeMutation.mutate(collaborator.userId)}
                    className="rounded-md p-1 text-muted-light dark:text-muted-dark hover:bg-surface-hover-light dark:hover:bg-surface-hover-dark"
                    aria-label="Remove collaborator"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </button>
                </>
              ) : (
                <span className="text-xs font-medium text-muted-light dark:text-muted-dark">
                  {collaborator.permission === 'EDITOR' ? 'Editor' : 'Viewer'}
                </span>
              )}
            </div>
          </div>
        ))}

        {collaboratorsQuery.data?.length === 0 && (
          <p className="py-3 text-center text-sm text-muted-light dark:text-muted-dark">
            No collaborators yet. Invite someone above.
          </p>
        )}
      </div>
    </Modal>
  );
};
