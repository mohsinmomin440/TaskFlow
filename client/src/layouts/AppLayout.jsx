import { useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  CheckSquare,
  FolderKanban,
  Kanban,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Users,
  X,
} from 'lucide-react';
import Breadcrumbs from '../components/common/Breadcrumbs';
import GlobalSearch from '../components/common/GlobalSearch';
import NotificationBell from '../components/common/NotificationBell';
import ProfileMenu from '../components/common/ProfileMenu';
import WorkspaceSwitcher from '../components/common/WorkspaceSwitcher';
import TaskDetailsDrawer from '../components/tasks/TaskDetailsDrawer';
import TaskFormModal from '../components/tasks/TaskFormModal';
import Button from '../components/ui/Button';
import { useSocket } from '../hooks/useSocket';
import { usePermissions } from '../hooks/usePermissions';
import { workspaceService } from '../services/workspace.service';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';
import { useWorkspaceStore } from '../store/workspaceStore';
import { cn } from '../utils/cn';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/tasks', label: 'My Tasks', icon: CheckSquare },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/kanban', label: 'Kanban Board', icon: Kanban },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/team', label: 'Team', icon: Users },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/notifications', label: 'Notifications', icon: Bell },
];

export default function AppLayout() {
  const user = useAuthStore((s) => s.user);
  const setWorkspaces = useWorkspaceStore((s) => s.setWorkspaces);
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const mobileSidebarOpen = useUiStore((s) => s.mobileSidebarOpen);
  const setMobileSidebarOpen = useUiStore((s) => s.setMobileSidebarOpen);
  const quickCreateOpen = useUiStore((s) => s.quickCreateOpen);
  const setQuickCreateOpen = useUiStore((s) => s.setQuickCreateOpen);
  const { canManageWorkspace } = usePermissions();
  const { connected } = useSocket();

  const { data: workspacesData } = useQuery({
    queryKey: ['workspaces'],
    queryFn: workspaceService.list,
  });

  useEffect(() => {
    if (workspacesData) {
      const preferred = useAuthStore.getState().user?.activeWorkspace;
      setWorkspaces(workspacesData, preferred);
    }
  }, [workspacesData, setWorkspaces]);

  useEffect(() => {
    if (user?.preferences?.theme === 'midnight') {
      document.body.classList.add('theme-midnight');
    } else {
      document.body.classList.remove('theme-midnight');
    }
  }, [user?.preferences?.theme]);

  const renderNavLinks = (isMobile = false) => (
    <nav aria-label="Primary navigation" className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={() => isMobile && setMobileSidebarOpen(false)}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
              isActive
                ? 'bg-[#8B7CFF]/15 text-[#F5F6FA] border border-[#8B7CFF]/30'
                : 'text-[#9299AA] hover:text-[#F5F6FA] hover:bg-[#171B25]'
            )
          }
        >
          <Icon className="h-4 w-4 shrink-0 text-[#8B7CFF]" />
          {(!sidebarCollapsed || isMobile) && <span className="truncate">{label}</span>}
        </NavLink>
      ))}

      <div className="my-3 border-t border-[#292F3D]" />

      <NavLink
        to="/settings"
        onClick={() => isMobile && setMobileSidebarOpen(false)}
        className={({ isActive }) =>
          cn(
            'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
            isActive
              ? 'bg-[#8B7CFF]/15 text-[#F5F6FA] border border-[#8B7CFF]/30'
              : 'text-[#9299AA] hover:text-[#F5F6FA] hover:bg-[#171B25]'
          )
        }
      >
        <Settings className="h-4 w-4 shrink-0 text-[#5B8CFF]" />
        {(!sidebarCollapsed || isMobile) && <span className="truncate">Settings</span>}
      </NavLink>

      {canManageWorkspace && (
        <NavLink
          to="/settings/workspace"
          onClick={() => isMobile && setMobileSidebarOpen(false)}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
              isActive
                ? 'bg-[#8B7CFF]/15 text-[#F5F6FA] border border-[#8B7CFF]/30'
                : 'text-[#9299AA] hover:text-[#F5F6FA] hover:bg-[#171B25]'
            )
          }
        >
          <Building2 className="h-4 w-4 shrink-0 text-[#5B8CFF]" />
          {(!sidebarCollapsed || isMobile) && <span className="truncate">Workspace</span>}
        </NavLink>
      )}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F5F6FA] flex">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col bg-[#11141C] border-r border-[#292F3D] shrink-0 transition-all duration-200 sticky top-0 h-screen',
          sidebarCollapsed ? 'w-[74px]' : 'w-64'
        )}
      >
        <div className="h-16 px-3.5 flex items-center justify-between border-b border-[#292F3D]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#8B7CFF] to-[#5B8CFF] flex items-center justify-center text-[#0B0D12] shrink-0">
              <CheckSquare className="h-4 w-4 stroke-[2.5]" />
            </div>
            {!sidebarCollapsed && (
              <span className="font-bold text-lg tracking-tight">TaskFlow</span>
            )}
          </div>
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-[#9299AA] hover:text-[#F5F6FA] hover:bg-[#171B25]"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="p-2.5 border-b border-[#292F3D]">
          <WorkspaceSwitcher collapsed={sidebarCollapsed} />
        </div>

        {renderNavLinks(false)}

        <div className="p-3 border-t border-[#292F3D] flex items-center gap-2 text-[11px] text-[#9299AA]">
          <span
            className={cn(
              'h-2 w-2 rounded-full shrink-0',
              connected ? 'bg-[#22C55E]' : 'bg-[#F59E0B]'
            )}
          />
          {!sidebarCollapsed && <span>{connected ? 'Realtime connected' : 'Syncing...'}</span>}
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/70 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileSidebarOpen(false);
          }}
        >
          <aside className="w-72 bg-[#11141C] border-r border-[#292F3D] flex flex-col h-full">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#292F3D]">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#8B7CFF] to-[#5B8CFF] flex items-center justify-center text-[#0B0D12]">
                  <CheckSquare className="h-4 w-4 stroke-[2.5]" />
                </div>
                <span className="font-bold text-lg">TaskFlow</span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileSidebarOpen(false)}
                className="p-1.5 rounded-lg text-[#9299AA] hover:text-[#F5F6FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-3 border-b border-[#292F3D]">
              <WorkspaceSwitcher />
            </div>
            {renderNavLinks(true)}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-[#11141C]/90 backdrop-blur-md border-b border-[#292F3D] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg bg-[#171B25] border border-[#292F3D] text-[#9299AA] hover:text-[#F5F6FA]"
            >
              <Menu className="h-4 w-4" />
            </button>
            <GlobalSearch />
          </div>

          <div className="flex items-center gap-2.5">
            <Button size="sm" onClick={() => setQuickCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">New Task</span>
            </Button>
            <NotificationBell />
            <ProfileMenu />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 space-y-5 max-w-[1600px] w-full mx-auto">
          <Breadcrumbs />
          <Outlet />
        </main>
      </div>

      <TaskFormModal open={quickCreateOpen} onClose={() => setQuickCreateOpen(false)} />
      <TaskDetailsDrawer />
    </div>
  );
}
