import { prisma } from '../config/prisma';

export const versionRepository = {
  create: (data: { documentId: string; content: string; authorId?: string; label?: string }) => {
    return prisma.version.create({ data });
  },

  listForDocument: (documentId: string) => {
    return prisma.version.findMany({
      where: { documentId },
      orderBy: { createdAt: 'desc' },
    });
  },

  findById: (id: string) => {
    return prisma.version.findUnique({ where: { id } });
  },

  /** Fetches the most recently created version for a document, if any. */
  findLatest: (documentId: string) => {
    return prisma.version.findFirst({
      where: { documentId },
      orderBy: { createdAt: 'desc' },
    });
  },
};
