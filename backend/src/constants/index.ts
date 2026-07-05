export const BCRYPT_SALT_ROUNDS = 12;

export const COOKIE_NAMES = {
  REFRESH_TOKEN: 'syncedit_refresh_token',
} as const;

export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  PAGE_SIZE: 12,
  MAX_PAGE_SIZE: 50,
} as const;

export const SOCKET_EVENTS = {
  JOIN_DOCUMENT: 'join-document',
  LEAVE_DOCUMENT: 'leave-document',
  SEND_CHANGES: 'send-changes',
  RECEIVE_CHANGES: 'receive-changes',
  TYPING: 'typing',
  CURSOR_UPDATE: 'cursor-update',
  DOCUMENT_SAVED: 'document-saved',
  USER_JOINED: 'user-joined',
  USER_LEFT: 'user-left',
  PRESENCE_UPDATE: 'presence-update',
  ERROR: 'socket-error',
} as const;

export const PRESENCE_COLORS = [
  '#F87171', '#FB923C', '#FBBF24', '#A3E635',
  '#34D399', '#22D3EE', '#60A5FA', '#A78BFA',
  '#F472B6', '#FB7185',
];

export const AUTOSAVE_DEBOUNCE_MS = 2000;
export const VERSION_SNAPSHOT_MIN_INTERVAL_MS = 10_000;
