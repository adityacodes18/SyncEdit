import { z } from 'zod';

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const createDocumentSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
});

export const updateDocumentSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  content: z.string().max(5_000_000).optional(),
});

export const listDocumentsQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(50).optional(),
  sortField: z.enum(['updatedAt', 'createdAt', 'title']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export const shareDocumentSchema = z.object({
  documentId: z.string().uuid(),
  email: z.string().trim().toLowerCase().email(),
  permission: z.enum(['EDITOR', 'VIEWER']),
});

export const updatePermissionSchema = z.object({
  permission: z.enum(['EDITOR', 'VIEWER']),
});

export const transferOwnershipSchema = z.object({
  newOwnerId: z.string().uuid(),
});

export const restoreVersionSchema = z.object({
  versionId: z.string().uuid(),
});
