import { create } from 'zustand';

export const useAuthStore = create((set) => ({
  user: null,
  accessToken: null,
  csrfToken: null,
  isAuthenticated: false,
  isBootstrapping: true,

  setSession: ({ user, accessToken, csrfToken }) =>
    set((state) => ({
      user: user !== undefined ? user : state.user,
      accessToken: accessToken !== undefined ? accessToken : state.accessToken,
      csrfToken: csrfToken !== undefined ? csrfToken : state.csrfToken,
      isAuthenticated: Boolean((user || state.user) && (accessToken || state.accessToken)),
      isBootstrapping: false,
    })),

  setUser: (user) =>
    set((state) => ({
      user,
      isAuthenticated: Boolean(user && state.accessToken),
    })),

  setBootstrapping: (isBootstrapping) => set({ isBootstrapping }),

  clearSession: () =>
    set({
      user: null,
      accessToken: null,
      csrfToken: null,
      isAuthenticated: false,
      isBootstrapping: false,
    }),
}));
