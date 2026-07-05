import { Permission } from '@prisma/client';
import { prisma } from '../config/prisma';

export const collaboratorRepository = {
  addOrUpdate: (documentId: string, userId: string, permission: Permission) => {
    return prisma.collaborator.upsert({
      where: { documentId_userId: { documentId, userId } },
      update: { permission },
      create: { documentId, userId, permission },
    });
  },

  remove: (documentId: string, userId: string) => {
    return prisma.collaborator.delete({
      where: { documentId_userId: { documentId, userId } },
    });
  },

  listForDocument: (documentId: string) => {
    return prisma.collaborator.findMany({
      where: { documentId },
      include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
    });
  },

  updatePermission: (documentId: string, userId: string, permission: Permission) => {
    return prisma.collaborator.update({
      where: { documentId_userId: { documentId, userId } },
      data: { permission },
    });
  },

  removeAllForOwnerSwap: (documentId: string, newOwnerId: string) => {
    // The new owner should no longer appear as a collaborator once promoted.
    return prisma.collaborator.deleteMany({ where: { documentId, userId: newOwnerId } });
  },
};
