import { useCallback, useEffect, useRef, useState } from 'react';
import { Socket } from 'socket.io-client';
import toast from 'react-hot-toast';
import { getSocket } from '../lib/socket';
import type { CursorPosition, PresenceUser, SelectionRange } from '../types';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'reconnecting';

interface ReceiveChangesPayload {
  documentId: string;
  content: string;
  version: number;
  authorId: string;
}

interface UseDocumentSocketOptions {
  documentId: string | undefined;
  currentUserId: string | undefined;
  onReceiveChanges: (payload: ReceiveChangesPayload) => void;
  onSaved: () => void;
}

interface TypingState {
  userId: string;
  name: string;
}

export function useDocumentSocket({
  documentId,
  currentUserId,
  onReceiveChanges,
  onSaved,
}: UseDocumentSocketOptions) {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [presenceUsers, setPresenceUsers] = useState<PresenceUser[]>([]);
  const [typingUsers, setTypingUsers] = useState<TypingState[]>([]);
  const socketRef = useRef<Socket | null>(null);
  const versionRef = useRef(0);

  // Keep latest callbacks in refs so socket listeners always call the
  // current closure without needing to be re-registered every render.
  const onReceiveChangesRef = useRef(onReceiveChanges);
  const onSavedRef = useRef(onSaved);
  useEffect(() => {
    onReceiveChangesRef.current = onReceiveChanges;
    onSavedRef.current = onSaved;
  }, [onReceiveChanges, onSaved]);

  useEffect(() => {
    if (!documentId) return;

    const socket = getSocket();
    socketRef.current = socket;
    if (!socket.connected) socket.connect();

    const handleConnect = () => {
      setConnectionStatus('connected');
      socket.emit('join-document', documentId);
    };

    const handleDisconnect = () => {
      setConnectionStatus('disconnected');
      toast.error('Connection lost. Trying to reconnect…', { id: 'conn-status' });
    };

    const handleReconnectAttempt = () => setConnectionStatus('reconnecting');

    const handleReceiveChanges = (payload: ReceiveChangesPayload) => {
      versionRef.current = payload.version;
      onReceiveChangesRef.current(payload);
    };

    const handlePresenceUpdate = (users: PresenceUser[]) => {
      setPresenceUsers(users.filter((u) => u.userId !== currentUserId));
    };

    const handleUserJoined = (presenceUser: PresenceUser) => {
      if (presenceUser.userId !== currentUserId) {
        toast.success(`${presenceUser.name} joined the document`, { icon: '👋' });
      }
    };

    const handleUserLeft = ({ userId }: { userId: string }) => {
      setTypingUsers((prev) => prev.filter((t) => t.userId !== userId));
    };

    const handleTyping = ({ userId, name, isTyping }: { userId: string; name: string; isTyping: boolean }) => {
      setTypingUsers((prev) => {
        if (isTyping) {
          if (prev.some((t) => t.userId === userId)) return prev;
          return [...prev, { userId, name }];
        }
        return prev.filter((t) => t.userId !== userId);
      });
    };

    const handleSocketError = (payload: { message: string }) => {
      toast.error(payload.message);
    };

    const handleDocumentSaved = () => {
      onSavedRef.current();
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('reconnect_attempt', handleReconnectAttempt);
    socket.io.on('reconnect', () => toast.success('Reconnected', { id: 'conn-status' }));
    socket.on('receive-changes', handleReceiveChanges);
    socket.on('presence-update', handlePresenceUpdate);
    socket.on('user-joined', handleUserJoined);
    socket.on('user-left', handleUserLeft);
    socket.on('typing', handleTyping);
    socket.on('socket-error', handleSocketError);
    socket.on('document-saved', handleDocumentSaved);

    if (socket.connected) handleConnect();

    return () => {
      socket.emit('leave-document', documentId);
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('reconnect_attempt', handleReconnectAttempt);
      socket.off('receive-changes', handleReceiveChanges);
      socket.off('presence-update', handlePresenceUpdate);
      socket.off('user-joined', handleUserJoined);
      socket.off('user-left', handleUserLeft);
      socket.off('typing', handleTyping);
      socket.off('socket-error', handleSocketError);
      socket.off('document-saved', handleDocumentSaved);
    };
  }, [documentId, currentUserId]);

  const sendChanges = useCallback((content: string) => {
    if (!documentId || !socketRef.current) return;
    socketRef.current.emit('send-changes', {
      documentId,
      content,
      version: versionRef.current,
    });
  }, [documentId]);

  const sendTyping = useCallback((isTyping: boolean) => {
    if (!documentId || !socketRef.current) return;
    socketRef.current.emit('typing', { documentId, isTyping });
  }, [documentId]);

  const sendCursor = useCallback(
    (cursor?: CursorPosition, selection?: SelectionRange) => {
      if (!documentId || !socketRef.current) return;
      socketRef.current.emit('cursor-update', { documentId, cursor, selection });
    },
    [documentId]
  );

  return { connectionStatus, presenceUsers, typingUsers, sendChanges, sendTyping, sendCursor };
}
