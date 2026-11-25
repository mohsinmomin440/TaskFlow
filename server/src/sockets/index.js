import mongoose from 'mongoose';
import { Server } from 'socket.io';
import env from '../config/env.js';
import { logger } from '../config/logger.js';
import User from '../models/User.js';
import WorkspaceMember from '../models/WorkspaceMember.js';
import { verifyAccessToken } from '../utils/jwt.js';

let ioInstance = null;

export function initSocketServer(httpServer) {
  if (ioInstance) {
    return ioInstance;
  }

  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.corsOrigins,
      credentials: true,
      methods: ['GET', 'POST'],
    },
    pingTimeout: 30000,
    pingInterval: 25000,
  });

  ioInstance.use(async (socket, next) => {
    try {
      const authHeader = socket.handshake.headers?.authorization || '';
      const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const rawToken = socket.handshake.auth?.token || bearer;

      if (!rawToken) {
        return next(new Error('UNAUTHORIZED: Authentication token required'));
      }

      const decoded = verifyAccessToken(rawToken);
      const user = await User.findById(decoded.sub);
      if (!user) {
        return next(new Error('UNAUTHORIZED: User not found'));
      }

      socket.data.userId = String(user._id);
      socket.data.user = user;
      return next();
    } catch (err) {
      return next(new Error(`UNAUTHORIZED: ${err.message}`));
    }
  });

  ioInstance.on('connection', (socket) => {
    const userId = socket.data.userId;
    socket.join(`user:${userId}`);

    socket.on('workspace:join', async (payload, ack) => {
      try {
        const workspaceId =
          typeof payload === 'string' ? payload : String(payload?.workspaceId || '');

        if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
          const response = { ok: false, code: 'INVALID_ID', message: 'Invalid workspace ID' };
          if (typeof ack === 'function') ack(response);
          return;
        }

        const isMember = await WorkspaceMember.exists({
          workspace: workspaceId,
          user: userId,
        });

        if (!isMember) {
          const response = {
            ok: false,
            code: 'WORKSPACE_FORBIDDEN',
            message: 'Access to workspace room denied',
          };
          socket.emit('error:forbidden', response);
          if (typeof ack === 'function') ack(response);
          return;
        }

        // Leave previous workspace rooms so user only listens to active subscribed workspace(s)
        for (const room of socket.rooms) {
          if (room.startsWith('workspace:') && room !== `workspace:${workspaceId}`) {
            socket.leave(room);
          }
        }

        socket.join(`workspace:${workspaceId}`);
        if (typeof ack === 'function') {
          ack({ ok: true, workspaceId });
        }
      } catch (err) {
        logger.error({ err }, 'Socket workspace:join failed');
        if (typeof ack === 'function') {
          ack({ ok: false, code: 'INTERNAL_ERROR', message: 'Failed to join workspace' });
        }
      }
    });

    socket.on('workspace:leave', (payload, ack) => {
      const workspaceId =
        typeof payload === 'string' ? payload : String(payload?.workspaceId || '');
      if (workspaceId) {
        socket.leave(`workspace:${workspaceId}`);
      }
      if (typeof ack === 'function') {
        ack({ ok: true });
      }
    });

    socket.on('disconnect', () => {
      logger.debug({ userId, socketId: socket.id }, 'Socket disconnected');
    });

    // Auto-join the user's active workspace room in background if they belong to it
    const activeWorkspace = socket.data.user?.activeWorkspace;
    if (activeWorkspace) {
      WorkspaceMember.exists({
        workspace: activeWorkspace,
        user: userId,
      })
        .then((isMember) => {
          if (isMember) {
            socket.join(`workspace:${String(activeWorkspace)}`);
          }
        })
        .catch((err) => logger.error({ err }, 'Socket active workspace auto-join failed'));
    }
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}

export function resetSocketServer() {
  if (ioInstance) {
    ioInstance.close();
  }
  ioInstance = null;
}

export function emitToWorkspace(workspaceId, event, payload) {
  if (!ioInstance || !workspaceId) return;
  ioInstance.to(`workspace:${String(workspaceId)}`).emit(event, payload);
}

export function emitToUser(userId, event, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${String(userId)}`).emit(event, payload);
}
