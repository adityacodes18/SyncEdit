import { prisma } from '../config/prisma';

export const tokenRepository = {
  create: (data: { token: string; userId: string; expiresAt: Date }) => {
    return prisma.refreshToken.create({ data });
  },

  findByToken: (token: string) => {
    return prisma.refreshToken.findUnique({ where: { token } });
  },

  revoke: (token: string) => {
    return prisma.refreshToken.update({ where: { token }, data: { revoked: true } });
  },

  revokeAllForUser: (userId: string) => {
    return prisma.refreshToken.updateMany({
      where: { userId, revoked: false },
      data: { revoked: true },
    });
  },

  deleteExpired: () => {
    return prisma.refreshToken.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  },
};
