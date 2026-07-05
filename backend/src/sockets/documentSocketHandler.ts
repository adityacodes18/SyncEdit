import { Server } from 'socket.io';
import { AuthenticatedSocket } from './socketAuth';
import { presenceManager } from './presenceManager';
import { syncStrategy } from './syncStrategy';
import { SOCKET_EVENTS, AUTOSAVE_DEBOUNCE_MS } from '../constants';
import { documentRepository } from '../repositories/documentRepository';
import { versionService } from '../services/versionService';
import { logger } from '../config/logger';
import {
  CursorPosition,
  SelectionRange,
  SendChangesPayload,
} from '../types';

// Debounce timers for persisting document content to Postgres, per document.
const saveTimers = new Map<string, NodeJS.Timeout>();

const scheduleSave = (io: Server, documentId: string, content: string, authorId: string) => {
  const existing = saveTimers.get(documentId);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(() => {
    saveTimers.delete(documentId);
    documentRepository
      .update(documentId, { content })
      .then(() => versionService.createSnapshot(documentId, authorId, content))
      .then(() => {
        io.to(documentId).emit(SOCKET_EVENTS.DOCUMENT_SAVED, {
          documentId,
          savedAt: new Date().toISOString(),
        });
      })
      .catch((err: unknown) => logger.error(`Failed to autosave document ${documentId}: ${String(err)}`));
  }, AUTOSAVE_DEBOUNCE_MS);

  saveTimers.set(documentId, timer);
};

export const registerDocumentSocketHandlers = (io: Server) => {
  io.on('connection', (socket) => {
    const authedSocket = socket as AuthenticatedSocket;
    const user = authedSocket.data.user;

    socket.on(SOCKET_EVENTS.JOIN_DOCUMENT, async (documentId: string) => {
      try {
        const permission = await documentRepository.getPermission(documentId, user.id);
        if (!permission) {
          socket.emit(SOCKET_EVENTS.ERROR, { message: 'You do not have access to this document' });
          return;
        }

        const doc = await documentRepository.findById(documentId);
        if (!doc) {
          socket.emit(SOCKET_EVENTS.ERROR, { message: 'Document not found' });
          return;
        }

        socket.join(documentId);
        syncStrategy.getSnapshot(documentId, doc.content);

        const presenceUser = presenceManager.join(documentId, socket.id, {
          userId: user.id,
          name: user.name,
          avatar: user.avatar,
        });

        socket.to(documentId).emit(SOCKET_EVENTS.USER_JOINED, presenceUser);
        io.to(documentId).emit(SOCKET_EVENTS.PRESENCE_UPDATE, presenceManager.list(documentId));
      } catch (err) {
        logger.error(`join-document error: ${String(err)}`);
        socket.emit(SOCKET_EVENTS.ERROR, { message: 'Failed to join document' });
      }
    });

    socket.on(SOCKET_EVENTS.LEAVE_DOCUMENT, (documentId: string) => {
      socket.leave(documentId);
      presenceManager.leave(documentId, socket.id);
      socket.to(documentId).emit(SOCKET_EVENTS.USER_LEFT, { userId: user.id });
      io.to(documentId).emit(SOCKET_EVENTS.PRESENCE_UPDATE, presenceManager.list(documentId));
    });

    socket.on(SOCKET_EVENTS.SEND_CHANGES, async (payload: SendChangesPayload) => {
      try {
        const permission = await documentRepository.getPermission(payload.documentId, user.id);
        if (permission !== 'OWNER' && permission !== 'EDITOR') {
          socket.emit(SOCKET_EVENTS.ERROR, { message: 'You do not have edit access to this document' });
          return;
        }

        const result = syncStrategy.applyChange(payload.documentId, payload.content, payload.version);

        // Broadcast the accepted authoritative state to everyone else in the room.
        socket.to(payload.documentId).emit(SOCKET_EVENTS.RECEIVE_CHANGES, {
          documentId: payload.documentId,
          content: result.content,
          version: result.version,
          authorId: user.id,
        });

        // If the sender's change was rejected as stale, resync them specifically.
        if (!result.accepted) {
          socket.emit(SOCKET_EVENTS.RECEIVE_CHANGES, {
            documentId: payload.documentId,
            content: result.content,
            version: result.version,
            authorId: user.id,
          });
          return;
        }

        scheduleSave(io, payload.documentId, result.content, user.id);
      } catch (err) {
        logger.error(`send-changes error: ${String(err)}`);
        socket.emit(SOCKET_EVENTS.ERROR, { message: 'Failed to sync changes' });
      }
    });

    socket.on(SOCKET_EVENTS.TYPING, (payload: { documentId: string; isTyping: boolean }) => {
      socket.to(payload.documentId).emit(SOCKET_EVENTS.TYPING, {
        userId: user.id,
        name: user.name,
        isTyping: payload.isTyping,
      });
    });

    socket.on(
      SOCKET_EVENTS.CURSOR_UPDATE,
      (payload: { documentId: string; cursor?: CursorPosition; selection?: SelectionRange }) => {
        const updated = presenceManager.updateCursor(payload.documentId, socket.id, {
          cursor: payload.cursor,
          selection: payload.selection,
        });
        if (updated) {
          socket.to(payload.documentId).emit(SOCKET_EVENTS.CURSOR_UPDATE, updated);
        }
      }
    );

    socket.on('disconnect', () => {
      const documentId = presenceManager.findRoomForSocket(socket.id);
      if (!documentId) return;

      presenceManager.leave(documentId, socket.id);
      socket.to(documentId).emit(SOCKET_EVENTS.USER_LEFT, { userId: user.id });
      io.to(documentId).emit(SOCKET_EVENTS.PRESENCE_UPDATE, presenceManager.list(documentId));

      // Release in-memory sync state once nobody remains in the room so
      // memory doesn't grow unbounded across many short-lived sessions.
      if (presenceManager.list(documentId).length === 0) {
        syncStrategy.releaseDocument(documentId);
      }
    });
  });
};
