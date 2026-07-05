import { prisma } from '../config/prisma';

export const userRepository = {
  findByEmail: (email: string) => {
    return prisma.user.findUnique({ where: { email } });
  },

  findById: (id: string) => {
    return prisma.user.findUnique({ where: { id } });
  },

  create: (data: { name: string; email: string; password: string }) => {
    return prisma.user.create({ data });
  },

  toPublic: (user: { id: string; name: string; email: string; avatar: string | null }) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
  }),
};
