import { create } from 'zustand';

const STORAGE_KEY = 'taskflow_active_workspace_id';

function readStoredWorkspaceId() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

function writeStoredWorkspaceId(id) {
  try {
    if (id) {
      window.localStorage.setItem(STORAGE_KEY, id);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage unavailability
  }
}

export const useWorkspaceStore = create((set) => ({
  activeWorkspaceId: readStoredWorkspaceId(),
  workspaces: [],
  activeWorkspace: null,
  activeRole: null,

  setWorkspaces: (workspaces, preferredId = null) =>
    set((state) => {
      const list = Array.isArray(workspaces) ? workspaces : [];
      const currentStored = state.activeWorkspaceId || readStoredWorkspaceId();
      const candidateId =
        currentStored && list.some((w) => String(w._id) === String(currentStored))
          ? currentStored
          : preferredId;
      const matched = list.find((w) => String(w._id) === String(candidateId)) || list[0] || null;
      const nextId = matched ? String(matched._id) : null;
      writeStoredWorkspaceId(nextId);

      return {
        workspaces: list,
        activeWorkspaceId: nextId,
        activeWorkspace: matched,
        activeRole: matched?.role || null,
      };
    }),

  setActiveWorkspaceId: (workspaceId) =>
    set((state) => {
      const nextId = workspaceId ? String(workspaceId) : null;
      writeStoredWorkspaceId(nextId);
      const matched =
        state.workspaces.find((w) => String(w._id) === nextId) || state.activeWorkspace;
      return {
        activeWorkspaceId: nextId,
        activeWorkspace: matched || null,
        activeRole: matched?.role || null,
      };
    }),

  clearWorkspace: () => {
    writeStoredWorkspaceId(null);
    set({
      activeWorkspaceId: null,
      workspaces: [],
      activeWorkspace: null,
      activeRole: null,
    });
  },
}));
