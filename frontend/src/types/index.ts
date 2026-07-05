export type Permission = 'OWNER' | 'EDITOR' | 'VIEWER';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
}

export interface DocumentSummary {
  id: string;
  title: string;
  content: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  collaboratorCount: number;
  permission: Permission;
  owner: PublicUser;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface Collaborator {
  id: string;
  documentId: string;
  userId: string;
  permission: Permission;
  createdAt: string;
  user: PublicUser;
}

export interface Version {
  id: string;
  documentId: string;
  content: string;
  createdAt: string;
  authorId: string | null;
  label: string | null;
}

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

export type SortField = 'updatedAt' | 'createdAt' | 'title';
export type SortOrder = 'asc' | 'desc';
