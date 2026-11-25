import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DashboardPage from '../pages/dashboard/DashboardPage';
import KanbanPage from '../pages/tasks/KanbanPage';
import TasksPage from '../pages/tasks/TasksPage';
import { dashboardService } from '../services/dashboard.service';
import { projectService } from '../services/project.service';
import { taskService } from '../services/task.service';
import { workspaceService } from '../services/workspace.service';
import { useAuthStore } from '../store/authStore';
import { useWorkspaceStore } from '../store/workspaceStore';

vi.mock('../services/dashboard.service', () => ({
  dashboardService: {
    getSummary: vi.fn(),
    getActivity: vi.fn(),
  },
}));

vi.mock('../services/task.service', () => ({
  taskService: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
    bulk: vi.fn(),
  },
}));

vi.mock('../services/project.service', () => ({
  projectService: {
    list: vi.fn(),
  },
}));

vi.mock('../services/workspace.service', () => ({
  workspaceService: {
    listMembers: vi.fn(),
  },
}));

function renderPage(ui) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Dashboard, Tasks & Kanban Components', () => {
  beforeEach(() => {
    useAuthStore.getState().setSession({
      user: { _id: 'u1', name: 'Maya Patel', email: 'maya@taskflow.dev' },
      accessToken: 'token-123',
    });
    useWorkspaceStore
      .getState()
      .setWorkspaces([{ _id: 'ws1', name: 'Core Team', role: 'OWNER' }], 'ws1');
    projectService.list.mockResolvedValue({
      items: [{ _id: 'p1', name: 'Launch API', key: 'API', color: '#8B7CFF' }],
      meta: { total: 1 },
    });
    workspaceService.listMembers.mockResolvedValue([
      { _id: 'm1', role: 'OWNER', user: { _id: 'u1', name: 'Maya Patel' } },
    ]);
  });

  it('renders dashboard loading, error retry, and live metrics from API', async () => {
    dashboardService.getSummary.mockRejectedValueOnce(new Error('Network down'));
    dashboardService.getActivity.mockResolvedValue([]);

    renderPage(<DashboardPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load dashboard');

    dashboardService.getSummary.mockResolvedValueOnce({
      totals: {
        totalTasks: 12,
        completedTasks: 8,
        pendingTasks: 4,
        overdueTasks: 1,
        todayTasks: 2,
        myPendingTasks: 3,
        activeProjects: 2,
        completionRate: 67,
      },
      priorityDistribution: [{ priority: 'HIGH', count: 5 }],
      weeklyProductivity: [{ date: '2026-11-25', label: 'Wed', created: 3, completed: 2 }],
      projectCompletion: [
        {
          projectId: 'p1',
          name: 'Launch API',
          color: '#8B7CFF',
          total: 6,
          completed: 4,
          completionRate: 67,
        },
      ],
      upcomingDeadlines: [],
      myTasks: [],
    });

    await userEvent.click(screen.getByRole('button', { name: /retry/i }));

    expect(await screen.findByText(/Welcome back, Maya/i)).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('Launch API')).toBeInTheDocument();
  });

  it('creates a new task and filters task list via API parameters', async () => {
    const user = userEvent.setup();
    taskService.list.mockResolvedValue({
      items: [
        {
          _id: 't1',
          title: 'Write backend tests',
          status: 'IN_PROGRESS',
          priority: 'HIGH',
          project: { _id: 'p1', name: 'Launch API', color: '#8B7CFF' },
          assignee: { _id: 'u1', name: 'Maya Patel' },
          subtasks: [],
        },
      ],
      meta: { page: 1, totalPages: 1, total: 1 },
    });
    taskService.create.mockResolvedValueOnce({ _id: 't2', title: 'Deploy production build' });

    renderPage(<TasksPage />);
    expect(await screen.findByText('Write backend tests')).toBeInTheDocument();

    // Filter by status triggers API call with status query param
    await user.selectOptions(screen.getByLabelText(/filter by status/i), 'COMPLETED');
    await waitFor(() => {
      expect(taskService.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'COMPLETED' })
      );
    });

    // Open New Task modal and submit
    await user.click(screen.getByRole('button', { name: /new task/i }));
    await user.type(screen.getByLabelText(/^title$/i), 'Deploy production build');
    await user.click(screen.getByRole('button', { name: /create task/i }));

    await waitFor(() => {
      expect(taskService.create).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Deploy production build' })
      );
    });
  });

  it('renders Kanban columns and places tasks in their persisted status columns', async () => {
    taskService.list.mockResolvedValueOnce({
      items: [
        { _id: 't10', title: 'Backlog Item', status: 'TODO', priority: 'LOW', subtasks: [] },
        {
          _id: 't11',
          title: 'Code Review Item',
          status: 'IN_REVIEW',
          priority: 'URGENT',
          subtasks: [],
        },
      ],
      meta: { total: 2 },
    });

    renderPage(<KanbanPage />);

    const todoCol = await screen.findByTestId('kanban-column-TODO');
    const reviewCol = screen.getByTestId('kanban-column-IN_REVIEW');

    expect(todoCol).toHaveTextContent('Backlog Item');
    expect(reviewCol).toHaveTextContent('Code Review Item');
  });
});
