import { Socket } from 'socket.io';
import { verifyAccessToken } from '../utils/jwt';
import { userRepository } from '../repositories/userRepository';
import { AuthenticatedUser } from '../types';

export interface AuthenticatedSocket extends Socket {
  data: {
    user: AuthenticatedUser;
  };
}

type NextFn = (err?: Error) => void;

export const socketAuthMiddleware = async (socket: Socket, next: NextFn): Promise<void> => {
  try {
    const token =
      (socket.handshake.auth?.token as string | undefined) ??
      (socket.handshake.headers.authorization?.toString().replace('Bearer ', '') as
        | string
        | undefined);

    if (!token) {
      next(new Error('Authentication token missing'));
      return;
    }

    const payload = verifyAccessToken(token);
    const user = await userRepository.findById(payload.userId);
    if (!user) {
      next(new Error('User no longer exists'));
      return;
    }

    (socket as AuthenticatedSocket).data.user = userRepository.toPublic(user);
    next();
  } catch {
    next(new Error('Invalid or expired token'));
  }
};
