import { PresenceUser } from '../types';
import { PRESENCE_COLORS } from '../constants';

/**
 * Tracks which users are present in which document rooms.
 * Keyed by documentId -> socketId -> PresenceUser.
 *
 * This is process-local in-memory state. For horizontal scaling across
 * multiple server instances, this would be backed by Redis (e.g. via the
 * @socket.io/redis-adapter) so presence is shared cluster-wide — the
 * public API here (join/leave/update/list) is intentionally kept small
 * so that swap can happen without touching call sites.
 */
class PresenceManager {
  private rooms = new Map<string, Map<string, PresenceUser>>();
  private colorCursor = 0;

  private nextColor(): string {
    const color = PRESENCE_COLORS[this.colorCursor % PRESENCE_COLORS.length];
    this.colorCursor += 1;
    return color;
  }

  join(documentId: string, socketId: string, user: Omit<PresenceUser, 'color'>): PresenceUser {
    if (!this.rooms.has(documentId)) {
      this.rooms.set(documentId, new Map());
    }
    const presenceUser: PresenceUser = { ...user, color: this.nextColor() };
    this.rooms.get(documentId)!.set(socketId, presenceUser);
    return presenceUser;
  }

  leave(documentId: string, socketId: string): void {
    const room = this.rooms.get(documentId);
    if (!room) return;
    room.delete(socketId);
    if (room.size === 0) {
      this.rooms.delete(documentId);
    }
  }

  updateCursor(documentId: string, socketId: string, patch: Partial<PresenceUser>): PresenceUser | undefined {
    const room = this.rooms.get(documentId);
    const user = room?.get(socketId);
    if (!user) return undefined;
    Object.assign(user, patch);
    return user;
  }

  list(documentId: string): PresenceUser[] {
    return Array.from(this.rooms.get(documentId)?.values() ?? []);
  }

  /** Finds which document room (if any) a disconnecting socket belonged to. */
  findRoomForSocket(socketId: string): string | undefined {
    for (const [documentId, members] of this.rooms.entries()) {
      if (members.has(socketId)) return documentId;
    }
    return undefined;
  }
}

export const presenceManager = new PresenceManager();
