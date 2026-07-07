import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { SortField, SortOrder } from '../types';

interface ListParams {
  userId: string;
  search?: string;
  page: number;
  pageSize: number;
  sortField: SortField;
  sortOrder: SortOrder;
}

export const documentRepository = {
  /**
   * Lists documents owned by OR shared with the user, with search/sort/pagination.
   */
  async list({ userId, search, page, pageSize, sortField, sortOrder }: ListParams) {
    const where: Prisma.DocumentWhereInput = {
      AND: [
        {
          OR: [{ ownerId: userId }, { collaborators: { some: { userId } } }],
        },
        search ? { title: { contains: search, mode: 'insensitive' } } : {},
      ],
    };

    const [items, total] = await Promise.all([
      prisma.document.findMany({
        where,
        orderBy: { [sortField]: sortOrder },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          owner: { select: { id: true, name: true, email: true, avatar: true } },
          collaborators: { select: { userId: true, permission: true } },
          _count: { select: { collaborators: true } },
        },
      }),
      prisma.document.count({ where }),
    ]);

    return { items, total };
  },

  findById: (id: string) => {
    return prisma.document.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, email: true, avatar: true } },
        collaborators: {
          include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
        },
      },
    });
  },

  create: (data: { title: string; ownerId: string; content?: string }) => {
    return prisma.document.create({
      data,
      include: {
        owner: { select: { id: true, name: true, email: true, avatar: true } },
      },
    });
  },

  update: (id: string, data: { title?: string; content?: string }) => {
  return prisma.document.update({
    where: { id },
    data,
    include: {
      owner: { select: { id: true, name: true, email: true, avatar: true } },
    },
  });
},

  delete: (id: string) => {
    return prisma.document.delete({ where: { id } });
  },

  /**
   * Returns the effective permission a user has on a document, or null if none.
   * OWNER for the document's owner, otherwise the collaborator's assigned permission.
   */
  async getPermission(documentId: string, userId: string): Promise<'OWNER' | 'EDITOR' | 'VIEWER' | null> {
    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      select: { ownerId: true },
    });
    if (!doc) return null;
    if (doc.ownerId === userId) return 'OWNER';

    const collaborator = await prisma.collaborator.findUnique({
      where: { documentId_userId: { documentId, userId } },
    });
    return collaborator?.permission ?? null;
  },

  transferOwnership: (documentId: string, newOwnerId: string) => {
    return prisma.document.update({ where: { id: documentId }, data: { ownerId: newOwnerId } });
  },
};
