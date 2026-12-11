import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  Activity as ActivityIcon,
  CheckCircle2,
  Clock,
  AlertOctagon,
  Bug,
  Layers,
  ArrowRight,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatRelativeTime, getErrorMessage } from '../utils/formatters';
import { TASK_STATUS_LABELS } from '../utils/constants';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import Badge from '../components/Badge';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';

const STATUS_BAR_COLORS = {
  TODO: 'bg-slate-400',
  IN_PROGRESS: 'bg-blue-500',
  IN_REVIEW: 'bg-amber-500',
  COMPLETED: 'bg-emerald-500',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, activityRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/dashboard/recent-activity'),
      ]);
      setStats(statsRes.data.stats);
      setActivities(activityRes.data.activities || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return <LoadingSpinner label="Loading workspace overview..." />;
  }

  if (error) {
    return <ErrorAlert message={error} onRetry={loadDashboard} />;
  }

  const statCards = [
    {
      label: 'Total Projects',
      value: stats?.totalProjects ?? 0,
      sub: `${stats?.activeProjects ?? 0} active`,
      icon: FolderKanban,
      accent: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Total Tasks',
      value: stats?.totalTasks ?? 0,
      sub: `${stats?.completedTasks ?? 0} completed`,
      icon: Layers,
      accent: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Pending Tasks',
      value: stats?.pendingTasks ?? 0,
      sub: `${stats?.overdueTasks ?? 0} overdue`,
      icon: Clock,
      accent: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Completed Tasks',
      value: stats?.completedTasks ?? 0,
      sub:
        stats?.totalTasks > 0
          ? `${Math.round((stats.completedTasks / stats.totalTasks) * 100)}% completion`
          : '0% completion',
      icon: CheckCircle2,
      accent: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Overdue Tasks',
      value: stats?.overdueTasks ?? 0,
      sub: 'Needs immediate attention',
      icon: AlertOctagon,
      accent: 'bg-rose-50 text-rose-600',
    },
    {
      label: 'Open Issues',
      value: stats?.openIssues ?? 0,
      sub: 'Open or in progress',
      icon: Bug,
      accent: 'bg-purple-50 text-purple-600',
    },
  ];

  const totalTasksForChart = stats?.totalTasks || 0;
  const distribution = stats?.taskStatusDistribution || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 p-6 text-white shadow-sm">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold">Welcome back, {user?.name}</h2>
          <p className="mt-1 text-sm text-indigo-100">
            Here is the real-time status of your projects, tasks, and open issues.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-sm font-medium text-white hover:bg-white/25 transition-colors"
          >
            View Projects
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/kanban"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 transition-colors"
          >
            Open Kanban Board
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex items-start justify-between"
            >
              <div>
                <p className="text-sm font-medium text-slate-500">{card.label}</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{card.value}</p>
                <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
              </div>
              <div className={`rounded-xl p-3 ${card.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts & Project Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Task Status Distribution */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">Task Status Distribution</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Breakdown across {totalTasksForChart} tracked task{totalTasksForChart === 1 ? '' : 's'}
          </p>

          <div className="mt-5 space-y-4">
            {Object.entries(TASK_STATUS_LABELS).map(([key, label]) => {
              const count = distribution[key] || 0;
              const percent = totalTasksForChart > 0 ? Math.round((count / totalTasksForChart) * 100) : 0;
              return (
                <div key={key}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-700">{label}</span>
                    <span className="text-slate-500">
                      {count} ({percent}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${STATUS_BAR_COLORS[key]}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Project Progress Indicators */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Project Progress</h3>
              <p className="text-xs text-slate-500 mt-0.5">Completion percentage by project</p>
            </div>
            <Link to="/projects" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
              All projects →
            </Link>
          </div>

          {!stats?.projectProgress?.length ? (
            <EmptyState
              icon={FolderKanban}
              title="No projects yet"
              description="Projects you own or join will display their progress metrics here."
            />
          ) : (
            <div className="space-y-4">
              {stats.projectProgress.map((proj) => (
                <div
                  key={proj._id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 hover:border-indigo-200 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <Link
                      to={`/projects/${proj._id}`}
                      className="text-sm font-semibold text-slate-900 hover:text-indigo-600"
                    >
                      {proj.name}
                    </Link>
                    <div className="flex items-center gap-2">
                      <Badge value={proj.status} />
                      <span className="text-xs text-slate-500">
                        Due {formatDate(proj.dueDate)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-2 flex-1 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                        style={{ width: `${proj.progress}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-slate-700 w-24 text-right">
                      {proj.completedTasks}/{proj.totalTasks} ({proj.progress}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Activity */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <ActivityIcon className="h-5 w-5 text-indigo-600" />
          <h3 className="text-base font-semibold text-slate-900">Recent Activity</h3>
        </div>

        {activities.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">
            No recent activity recorded yet. Create a project, task, or issue to get started.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {activities.map((item) => (
              <li key={item._id} className="flex items-start justify-between gap-4 py-3.5">
                <div className="flex items-start gap-3">
                  <Avatar
                    name={item.user?.name || 'User'}
                    color={item.user?.avatarColor}
                    size="sm"
                  />
                  <div>
                    <p className="text-sm text-slate-800">
                      <span className="font-semibold">{item.user?.name || 'Team Member'}</span>{' '}
                      <span className="text-slate-600">{item.description}</span>
                    </p>
                    {item.project?.name && (
                      <p className="text-xs text-indigo-600 mt-0.5">{item.project.name}</p>
                    )}
                  </div>
                </div>
                <span className="text-xs text-slate-400 whitespace-nowrap">
                  {formatRelativeTime(item.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
