/**
 * Sync strategy abstraction.
 *
 * The socket layer never manipulates document content directly — it always
 * goes through a SyncStrategy. Today `LastWriteWinsStrategy` is used: the
 * server tracks a monotonic version counter per document and simply accepts
 * whichever edit arrives with the highest version, broadcasting the resulting
 * content to every other client in the room. This is safe for the common
 * single-active-editor-at-a-time case and for brief overlaps, since Monaco's
 * onChange events fire many times per second and the client rebases on every
 * broadcast.
 *
 * To upgrade to full CRDT-based conflict resolution (Yjs), only this file
 * and its client-side counterpart need to change:
 *   - Replace the in-memory `documentVersions` map with a `Y.Doc` per room
 *     (or a Yjs "document manager" backed by y-websocket / y-redis).
 *   - `applyChange` would decode an incoming Yjs update (Uint8Array) via
 *     `Y.applyUpdate(doc, update)` instead of comparing version numbers.
 *   - `getSnapshot` would call `Y.encodeStateAsUpdate(doc)`.
 *   - The `send-changes` / `receive-changes` socket payloads would carry
 *     binary Yjs update deltas instead of full-content strings.
 * Because socketHandlers.ts only calls the three methods below, none of the
 * room-join, presence, typing-indicator, or persistence logic needs to
 * change when that swap happens.
 */
export interface SyncStrategy {
  /** Applies an incoming change for a document, returns the accepted state + version. */
  applyChange(documentId: string, incomingContent: string, incomingVersion: number): {
    accepted: boolean;
    content: string;
    version: number;
  };

  /** Returns the current authoritative snapshot for a document, initializing it if needed. */
  getSnapshot(documentId: string, initialContent: string): { content: string; version: number };

  /** Clears in-memory state for a document (called when the last client leaves). */
  releaseDocument(documentId: string): void;
}

interface DocState {
  content: string;
  version: number;
}

class LastWriteWinsStrategy implements SyncStrategy {
  private state = new Map<string, DocState>();

  getSnapshot(documentId: string, initialContent: string): DocState {
    if (!this.state.has(documentId)) {
      this.state.set(documentId, { content: initialContent, version: 0 });
    }
    return this.state.get(documentId)!;
  }

  applyChange(documentId: string, incomingContent: string, incomingVersion: number) {
    const current = this.state.get(documentId) ?? { content: '', version: 0 };

    // Reject stale changes (a change based on an older version than what
    // the server has already accepted) — the sender will be corrected via
    // the next `receive-changes` broadcast, which acts as a resync.
    if (incomingVersion < current.version) {
      return { accepted: false, content: current.content, version: current.version };
    }

    const next: DocState = { content: incomingContent, version: current.version + 1 };
    this.state.set(documentId, next);
    return { accepted: true, ...next };
  }

  releaseDocument(documentId: string): void {
    this.state.delete(documentId);
  }
}

export const syncStrategy: SyncStrategy = new LastWriteWinsStrategy();
