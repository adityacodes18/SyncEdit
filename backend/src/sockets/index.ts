import { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { env } from '../config/env';
import { socketAuthMiddleware } from './socketAuth';
import { registerDocumentSocketHandlers } from './documentSocketHandler';
import { logger } from '../config/logger';

export const createSocketServer = (httpServer: HttpServer): Server => {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      credentials: true,
    },
    // Helps detect and clean up stale/half-open connections quickly.
    pingInterval: 10_000,
    pingTimeout: 15_000,
  });

  io.use(socketAuthMiddleware);
  registerDocumentSocketHandlers(io);

  io.on('connection', (socket) => {
    logger.debug(`Socket connected: ${socket.id}`);
    socket.on('disconnect', (reason) => {
      logger.debug(`Socket disconnected: ${socket.id} (${reason})`);
    });
  });

  return io;
};
