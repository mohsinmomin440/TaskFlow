import { Navigate, Outlet } from 'react-router-dom';
import { useWorkspaceStore } from '../store/workspaceStore';

export default function RoleRoute({ allowedRoles = [] }) {
  const activeRole = useWorkspaceStore((s) => s.activeRole);
  const workspaces = useWorkspaceStore((s) => s.workspaces);

  if (!workspaces.length) {
    return <Outlet />;
  }

  if (allowedRoles.length && activeRole && !allowedRoles.includes(activeRole)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
