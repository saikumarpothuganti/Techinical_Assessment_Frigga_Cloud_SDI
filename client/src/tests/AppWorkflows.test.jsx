import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { AppRoutes } from '../App';
import api from '../services/api';

vi.mock('../services/api', async () => {
  const actual = await vi.importActual('../services/api');
  return {
    ...actual,
    default: {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
      interceptors: {
        request: { use: vi.fn() },
        response: { use: vi.fn() },
      },
    },
  };
});

const renderWithProviders = (initialEntries = ['/login']) => {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
};

describe('DevFlow Frontend Workflows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockRejectedValue(new Error('Not logged in'));
  });

  it('redirects unauthenticated users from protected /dashboard to /login', async () => {
    renderWithProviders(['/dashboard']);
    expect(await screen.findByText(/sign in to devflow/i)).toBeInTheDocument();
  });

  it('validates login form and shows server error on invalid credentials', async () => {
    const user = userEvent.setup();
    renderWithProviders(['/login']);

    const submitBtn = await screen.findByRole('button', { name: /sign in/i });
    await user.click(submitBtn);
    expect(screen.getByText(/email is required/i)).toBeInTheDocument();

    api.post.mockRejectedValueOnce({
      response: { data: { message: 'Invalid email or password.' } },
    });

    await user.type(screen.getByLabelText(/email address/i), 'wrong@devflow.dev');
    await user.type(screen.getByLabelText(/password/i), 'BadPass123');
    await user.click(submitBtn);

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
  });

  it('registers a user and navigates to dashboard displaying real backend stats', async () => {
    const user = userEvent.setup();
    api.post.mockResolvedValueOnce({
      data: {
        token: 'jwt-token',
        user: { _id: 'u1', name: 'Priya Nair', email: 'priya@devflow.dev', role: 'DEVELOPER' },
      },
    });
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: {
            user: { _id: 'u1', name: 'Priya Nair', email: 'priya@devflow.dev', role: 'DEVELOPER' },
          },
        });
      }
      if (url === '/dashboard/stats') {
        return Promise.resolve({
          data: {
            stats: {
              totalProjects: 2,
              activeProjects: 1,
              totalTasks: 5,
              completedTasks: 3,
              pendingTasks: 2,
              overdueTasks: 1,
              openIssues: 2,
              taskStatusDistribution: { TODO: 1, IN_PROGRESS: 1, IN_REVIEW: 0, COMPLETED: 3 },
              projectProgress: [],
            },
          },
        });
      }
      if (url === '/dashboard/recent-activity') {
        return Promise.resolve({ data: { activities: [] } });
      }
      return Promise.resolve({ data: {} });
    });

    renderWithProviders(['/register']);

    await user.type(await screen.findByLabelText(/full name/i), 'Priya Nair');
    await user.type(screen.getByLabelText(/work email/i), 'priya@devflow.dev');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/welcome back, priya nair/i)).toBeInTheDocument();
    expect(screen.getByText('Total Projects')).toBeInTheDocument();
    expect(screen.getByText('Open Issues')).toBeInTheDocument();
  });

  it('loads Kanban board and persists task status change via PATCH', async () => {
    const user = userEvent.setup();
    sessionStorage.setItem('devflow_auth_token', 'fake-token');

    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: {
            user: { _id: 'u1', name: 'Rohan', email: 'rohan@devflow.dev', role: 'DEVELOPER' },
          },
        });
      }
      if (url === '/tasks') {
        return Promise.resolve({
          data: {
            tasks: [
              {
                _id: 't1',
                title: 'Fix auth redirect',
                status: 'TODO',
                priority: 'HIGH',
                project: { _id: 'p1', name: 'Portal' },
                assignedTo: { _id: 'u1', name: 'Rohan' },
              },
            ],
          },
        });
      }
      if (url === '/projects') {
        return Promise.resolve({ data: { projects: [{ _id: 'p1', name: 'Portal' }] } });
      }
      return Promise.resolve({ data: {} });
    });
    api.patch.mockResolvedValueOnce({ data: { success: true } });

    renderWithProviders(['/kanban']);

    expect(await screen.findByText('Fix auth redirect')).toBeInTheDocument();
    const select = screen.getByLabelText(/move fix auth redirect to status/i);
    await user.selectOptions(select, 'IN_PROGRESS');

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/tasks/t1/status', { status: 'IN_PROGRESS' });
    });
  });

  it('allows project creation, task creation, and issue reporting in authenticated workspace', async () => {
    const user = userEvent.setup();
    sessionStorage.setItem('devflow_auth_token', 'fake-token');

    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: {
            user: { _id: 'pm1', name: 'PM', email: 'pm@devflow.dev', role: 'PROJECT_MANAGER' },
          },
        });
      }
      if (url === '/projects') {
        return Promise.resolve({
          data: {
            projects: [{ _id: 'p1', name: 'Core API', owner: { _id: 'pm1' }, members: [] }],
            pagination: { page: 1, totalPages: 1 },
          },
        });
      }
      if (url === '/tasks') {
        return Promise.resolve({ data: { tasks: [] } });
      }
      if (url === '/issues') {
        return Promise.resolve({ data: { issues: [] } });
      }
      return Promise.resolve({ data: {} });
    });

    api.post.mockResolvedValue({ data: { success: true } });

    renderWithProviders(['/projects']);
    const newProjBtn = await screen.findByRole('button', { name: /new project/i });
    await user.click(newProjBtn);
    await user.type(screen.getByLabelText(/project name/i), 'DevFlow v2');
    await user.click(screen.getByRole('button', { name: /create project/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/projects',
        expect.objectContaining({ name: 'DevFlow v2' })
      );
    });

    // Navigate to Tasks and create a task
    await user.click(screen.getAllByRole('link', { name: /tasks/i })[0]);
    const newTaskBtn = await screen.findByRole('button', { name: /new task/i });
    await user.click(newTaskBtn);
    await user.type(screen.getByLabelText(/task title/i), 'Write API tests');
    await user.click(screen.getByRole('button', { name: /create task/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/tasks',
        expect.objectContaining({ title: 'Write API tests', project: 'p1' })
      );
    });

    // Navigate to Issues and report an issue
    await user.click(screen.getAllByRole('link', { name: /issues/i })[0]);
    const reportBtn = await screen.findByRole('button', { name: /report issue/i });
    await user.click(reportBtn);
    await user.type(screen.getByLabelText(/issue title/i), 'Timeout on export');
    await user.type(screen.getByLabelText(/description/i), 'Export times out after 30s');
    await user.click(screen.getByRole('button', { name: /submit issue/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/issues',
        expect.objectContaining({ title: 'Timeout on export', project: 'p1' })
      );
    });
  });
});
