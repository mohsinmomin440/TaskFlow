import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import ErrorBoundary from './components/common/ErrorBoundary';
import ToastViewport from './components/ui/Toast';
import { SocketProvider } from './context/SocketContext';
import AppRoutes from './routes/AppRoutes';
import { authService } from './services/auth.service';
import { createQueryClient } from './services/queryClient';
import { useAuthStore } from './store/authStore';

const queryClient = createQueryClient();

function SessionBootstrapper({ children }) {
  const setSession = useAuthStore((s) => s.setSession);
  const clearSession = useAuthStore((s) => s.clearSession);

  useEffect(() => {
    let active = true;
    authService
      .refresh()
      .then((data) => {
        if (active && data?.accessToken && data?.user) {
          setSession({
            user: data.user,
            accessToken: data.accessToken,
            csrfToken: data.csrfToken,
          });
        } else if (active) {
          clearSession();
        }
      })
      .catch(() => {
        if (active) clearSession();
      });

    return () => {
      active = false;
    };
  }, [setSession, clearSession]);

  return children;
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <SessionBootstrapper>
            <SocketProvider>
              <AppRoutes />
              <ToastViewport />
            </SocketProvider>
          </SessionBootstrapper>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
