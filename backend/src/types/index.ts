import { Permission } from '@prisma/client';

export interface JwtAccessPayload {
  userId: string;
  email: string;
}

export interface JwtRefreshPayload {
  userId: string;
  tokenId: string;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
}

export interface DocumentWithMeta {
  id: string;
  title: string;
  content: string;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
  collaboratorCount: number;
  permission: Permission | 'OWNER';
  owner: PublicUser;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type SortField = 'updatedAt' | 'createdAt' | 'title';
export type SortOrder = 'asc' | 'desc';

// Socket.io event payload types
export interface CursorPosition {
  lineNumber: number;
  column: number;
}

export interface SelectionRange {
  startLineNumber: number;
  startColumn: number;
  endLineNumber: number;
  endColumn: number;
}

export interface PresenceUser {
  userId: string;
  name: string;
  avatar: string | null;
  color: string;
  cursor?: CursorPosition;
  selection?: SelectionRange;
}

export interface SendChangesPayload {
  documentId: string;
  content: string;
  version: number;
}

export interface ReceiveChangesPayload {
  documentId: string;
  content: string;
  version: number;
  authorId: string;
}
