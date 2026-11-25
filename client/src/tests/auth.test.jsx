import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ProtectedRoute from '../routes/ProtectedRoute';
import { authService } from '../services/auth.service';
import { createQueryClient } from '../services/queryClient';
import { useAuthStore } from '../store/authStore';
import { useWorkspaceStore } from '../store/workspaceStore';

vi.mock('../services/auth.service', () => ({
  authService: {
    login: vi.fn(),
    register: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
  },
}));

function renderWithRouter(ui, initialEntries = ['/']) {
  const qc = createQueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Frontend Authentication & Protected Routes', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
    useWorkspaceStore.getState().clearWorkspace();
  });

  it('validates login inputs, shows API error states, and signs in successfully', async () => {
    const user = userEvent.setup();
    authService.login.mockRejectedValueOnce({
      response: { data: { message: 'Invalid email or password' } },
    });

    renderWithRouter(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<div>Dashboard Target</div>} />
      </Routes>,
      ['/login']
    );

    await user.type(screen.getByLabelText(/email address/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'WrongPass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');

    authService.login.mockResolvedValueOnce({
      user: { _id: 'u1', name: 'Alex', email: 'alex@example.com' },
      accessToken: 'jwt-access-token',
      csrfToken: 'csrf-123',
    });

    await user.clear(screen.getByLabelText(/^password$/i));
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Dashboard Target')).toBeInTheDocument();
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });

  it('registers a new user and sets active workspace', async () => {
    const user = userEvent.setup();
    authService.register.mockResolvedValueOnce({
      user: { _id: 'u2', name: 'Sam Lee', email: 'sam@example.com' },
      workspace: { _id: 'ws1', name: 'Sam Studio' },
      accessToken: 'jwt-reg-token',
      csrfToken: 'csrf-reg',
    });

    renderWithRouter(
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/dashboard" element={<div>Registered Dashboard</div>} />
      </Routes>,
      ['/register']
    );

    await user.type(screen.getByLabelText(/full name/i), 'Sam Lee');
    await user.type(screen.getByLabelText(/email address/i), 'sam@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass123');
    await user.type(screen.getByLabelText(/initial workspace name/i), 'Sam Studio');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Registered Dashboard')).toBeInTheDocument();
    await waitFor(() => {
      expect(useWorkspaceStore.getState().activeWorkspaceId).toBe('ws1');
    });
  });

  it('redirects unauthenticated visitors away from protected routes and renders when authenticated', async () => {
    renderWithRouter(
      <Routes>
        <Route path="/login" element={<div>Login Gate</div>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<div>Private Workspace</div>} />
        </Route>
      </Routes>,
      ['/dashboard']
    );

    expect(await screen.findByText('Login Gate')).toBeInTheDocument();

    useAuthStore.getState().setSession({
      user: { _id: 'u1', name: 'Alex' },
      accessToken: 'valid-token',
    });

    renderWithRouter(
      <Routes>
        <Route path="/login" element={<div>Login Gate</div>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<div>Private Workspace</div>} />
        </Route>
      </Routes>,
      ['/dashboard']
    );

    expect(await screen.findByText('Private Workspace')).toBeInTheDocument();
  });
});
