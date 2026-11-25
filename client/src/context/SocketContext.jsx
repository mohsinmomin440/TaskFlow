import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { SocketContext } from '../hooks/useSocket';
import { useAuthStore } from '../store/authStore';
import { useWorkspaceStore } from '../store/workspaceStore';
import { useUiStore } from '../store/uiStore';

export function SocketProvider({ children }) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const queryClient = useQueryClient();
  const addToast = useUiStore((s) => s.addToast);

  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setConnected(false);
      return;
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const socket = io(socketUrl, {
      auth: { token: accessToken },
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
    });

    socketRef.current = socket;

    const invalidateWorkspaceQueries = () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
    };

    socket.on('connect', () => {
      setConnected(true);
      const wsId = useWorkspaceStore.getState().activeWorkspaceId;
      if (wsId) {
        socket.emit('workspace:join', { workspaceId: wsId });
      }
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('task:created', () => {
      invalidateWorkspaceQueries();
    });

    socket.on('task:updated', (task) => {
      invalidateWorkspaceQueries();
      if (task?._id) {
        queryClient.invalidateQueries({ queryKey: ['task', task._id] });
      }
    });

    socket.on('task:deleted', ({ taskId }) => {
      invalidateWorkspaceQueries();
      if (taskId) {
        queryClient.removeQueries({ queryKey: ['task', taskId] });
      }
    });

    socket.on('task:statusChanged', ({ taskId }) => {
      invalidateWorkspaceQueries();
      if (taskId) {
        queryClient.invalidateQueries({ queryKey: ['task', taskId] });
      }
    });

    socket.on('task:assigned', () => {
      invalidateWorkspaceQueries();
    });

    socket.on('comment:created', ({ taskId }) => {
      if (taskId) {
        queryClient.invalidateQueries({ queryKey: ['task', taskId] });
        queryClient.invalidateQueries({ queryKey: ['task-comments', taskId] });
      }
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    });

    socket.on('project:updated', () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
    });

    socket.on('workspace:memberAdded', () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-members'] });
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
    });

    socket.on('notification:new', (notification) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      if (notification?.title) {
        addToast({
          title: notification.title,
          message: notification.message,
          variant: 'info',
        });
      }
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [isAuthenticated, accessToken, queryClient, addToast]);

  useEffect(() => {
    const socket = socketRef.current;
    if (socket && connected && activeWorkspaceId) {
      socket.emit('workspace:join', { workspaceId: activeWorkspaceId });
    }
  }, [activeWorkspaceId, connected]);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, connected }}>
      {children}
    </SocketContext.Provider>
  );
}
