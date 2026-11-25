import { create } from 'zustand';

let toastCounter = 0;

export const useUiStore = create((set) => ({
  sidebarCollapsed: false,
  mobileSidebarOpen: false,
  quickCreateOpen: false,
  activeTaskDrawerId: null,
  toasts: [],

  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
  setQuickCreateOpen: (open) => set({ quickCreateOpen: open }),
  openTaskDrawer: (taskId) => set({ activeTaskDrawerId: taskId }),
  closeTaskDrawer: () => set({ activeTaskDrawerId: null }),

  addToast: ({ title, message = '', variant = 'info', duration = 4200 }) => {
    toastCounter += 1;
    const id = `toast-${toastCounter}-${Date.now()}`;
    set((s) => ({
      toasts: [...s.toasts.slice(-4), { id, title, message, variant }],
    }));

    if (duration > 0) {
      setTimeout(() => {
        set((s) => ({
          toasts: s.toasts.filter((t) => t.id !== id),
        }));
      }, duration);
    }

    return id;
  },

  removeToast: (id) =>
    set((s) => ({
      toasts: s.toasts.filter((t) => t.id !== id),
    })),
}));
