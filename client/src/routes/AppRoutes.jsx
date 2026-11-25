import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Spinner from '../components/ui/Spinner';
import { WORKSPACE_ROLES } from '../constants/enums';
import AppLayout from '../layouts/AppLayout';
import AuthLayout from '../layouts/AuthLayout';
import ProtectedRoute from './ProtectedRoute';
import PublicOnlyRoute from './PublicOnlyRoute';
import RoleRoute from './RoleRoute';

const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../pages/auth/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('../pages/auth/VerifyEmailPage'));
const AcceptInvitePage = lazy(() => import('../pages/auth/AcceptInvitePage'));

const DashboardPage = lazy(() => import('../pages/dashboard/DashboardPage'));
const TasksPage = lazy(() => import('../pages/tasks/TasksPage'));
const TaskDetailsPage = lazy(() => import('../pages/tasks/TaskDetailsPage'));
const ProjectsPage = lazy(() => import('../pages/projects/ProjectsPage'));
const ProjectDetailsPage = lazy(() => import('../pages/projects/ProjectDetailsPage'));
const KanbanPage = lazy(() => import('../pages/tasks/KanbanPage'));
const CalendarPage = lazy(() => import('../pages/calendar/CalendarPage'));
const TeamPage = lazy(() => import('../pages/team/TeamPage'));
const NotificationsPage = lazy(() => import('../pages/notifications/NotificationsPage'));
const AnalyticsPage = lazy(() => import('../pages/analytics/AnalyticsPage'));
const ProfilePage = lazy(() => import('../pages/settings/ProfilePage'));
const SettingsPage = lazy(() => import('../pages/settings/SettingsPage'));
const WorkspaceSettingsPage = lazy(() => import('../pages/settings/WorkspaceSettingsPage'));

const UnauthorizedPage = lazy(() => import('../pages/errors/UnauthorizedPage'));
const NotFoundPage = lazy(() => import('../pages/errors/NotFoundPage'));

function PageFallback() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <Spinner size="lg" />
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route element={<PublicOnlyRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
          </Route>
        </Route>

        <Route element={<AuthLayout />}>
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/invitations/accept" element={<AcceptInvitePage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/tasks/:id" element={<TaskDetailsPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:id" element={<ProjectDetailsPage />} />
            <Route path="/kanban" element={<KanbanPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/team" element={<TeamPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />

            <Route
              element={<RoleRoute allowedRoles={[WORKSPACE_ROLES.OWNER, WORKSPACE_ROLES.ADMIN]} />}
            >
              <Route path="/settings/workspace" element={<WorkspaceSettingsPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
