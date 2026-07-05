import { documentRepository } from '../repositories/documentRepository';
import { versionRepository } from '../repositories/versionRepository';
import { AppError } from '../utils/AppError';
import { DocumentWithMeta, PaginatedResult, SortField, SortOrder } from '../types';
import { PAGINATION_DEFAULTS } from '../constants';

interface ListInput {
  userId: string;
  search?: string;
  page?: number;
  pageSize?: number;
  sortField?: SortField;
  sortOrder?: SortOrder;
}

const toMeta = (
  doc:
    | (Awaited<ReturnType<typeof documentRepository.findById>> & {
        _count?: { collaborators: number };
        collaborators?: Array<{ userId: string; permission: string }>;
      })
    | null,
  userId: string
): DocumentWithMeta => {
  if (!doc) throw AppError.notFound('Document not found');

  const collaboratorCount = doc._count?.collaborators ?? doc.collaborators?.length ?? 0;
  const permission =
    doc.ownerId === userId
      ? 'OWNER'
      : (doc.collaborators?.find((c: { userId: string }) => c.userId === userId)?.permission as
          | 'EDITOR'
          | 'VIEWER'
          | undefined) ?? 'VIEWER';

  return {
    id: doc.id,
    title: doc.title,
    content: doc.content,
    ownerId: doc.ownerId,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    collaboratorCount,
    permission,
    owner: doc.owner,
  };
};

export const documentService = {
  async list(input: ListInput): Promise<PaginatedResult<DocumentWithMeta>> {
    const page = input.page ?? PAGINATION_DEFAULTS.PAGE;
    const pageSize = Math.min(
      input.pageSize ?? PAGINATION_DEFAULTS.PAGE_SIZE,
      PAGINATION_DEFAULTS.MAX_PAGE_SIZE
    );
    const sortField = input.sortField ?? 'updatedAt';
    const sortOrder = input.sortOrder ?? 'desc';

    const { items, total } = await documentRepository.list({
      userId: input.userId,
      search: input.search,
      page,
      pageSize,
      sortField,
      sortOrder,
    });

    return {
      items: items.map((doc: Awaited<ReturnType<typeof documentRepository.findById>> & {
        _count?: { collaborators: number };
        collaborators?: Array<{ userId: string; permission: string }>;
      }) => toMeta(doc, input.userId)),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  },

  async getById(documentId: string, userId: string): Promise<DocumentWithMeta> {
    const permission = await documentRepository.getPermission(documentId, userId);
    if (!permission) {
      throw AppError.forbidden('You do not have access to this document');
    }
    const doc = await documentRepository.findById(documentId);
    return toMeta(doc, userId);
  },

  async create(userId: string, title?: string) {
    const doc = await documentRepository.create({
      title: title?.trim() || 'Untitled Document',
      ownerId: userId,
      content: '',
    });
    await versionRepository.create({ documentId: doc.id, content: '', authorId: userId, label: 'Created' });
    return toMeta(doc, userId);
  },

  async update(documentId: string, userId: string, data: { title?: string; content?: string }) {
    const permission = await documentRepository.getPermission(documentId, userId);
    if (permission !== 'OWNER' && permission !== 'EDITOR') {
      throw AppError.forbidden('You do not have edit access to this document');
    }
    const updated = await documentRepository.update(documentId, data);

    if (typeof data.content === 'string') {
      await versionRepository.create({
        documentId,
        content: data.content,
        authorId: userId,
        label: 'Manual save',
      });
    }

    return toMeta(updated, userId);
  },

  async delete(documentId: string, userId: string) {
    const permission = await documentRepository.getPermission(documentId, userId);
    if (permission !== 'OWNER') {
      throw AppError.forbidden('Only the owner can delete this document');
    }
    await documentRepository.delete(documentId);
  },

  async duplicate(documentId: string, userId: string) {
    const permission = await documentRepository.getPermission(documentId, userId);
    if (!permission) {
      throw AppError.forbidden('You do not have access to this document');
    }
    const original = await documentRepository.findById(documentId);
    if (!original) throw AppError.notFound('Document not found');

    const copy = await documentRepository.create({
      title: `${original.title} (Copy)`,
      ownerId: userId,
      content: original.content,
    });
    await versionRepository.create({
      documentId: copy.id,
      content: original.content,
      authorId: userId,
      label: 'Duplicated',
    });
    return toMeta(copy, userId);
  },

  async rename(documentId: string, userId: string, title: string) {
    return this.update(documentId, userId, { title });
  },
};
