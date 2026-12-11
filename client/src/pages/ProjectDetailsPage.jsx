import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Users, CheckSquare, Bug, Columns3 } from 'lucide-react';
import api from '../services/api';
import { formatDate, getErrorMessage, isTaskOverdue } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import Badge from '../components/Badge';
import Avatar from '../components/Avatar';

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/projects/${id}`);
      setProject(data.project);
      setTasks(data.tasks || []);
      setIssues(data.issues || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load project details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  if (loading) return <LoadingSpinner label="Loading project workspace..." />;
  if (error) return <ErrorAlert message={error} onRetry={loadDetails} />;
  if (!project) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to={`/kanban?project=${project._id}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Columns3 className="h-4 w-4 text-indigo-600" />
            Kanban View
          </Link>
          <Link
            to={`/team?project=${project._id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Users className="h-4 w-4" />
            Manage Team
          </Link>
        </div>
      </div>

      {/* Overview Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold text-slate-900">{project.name}</h2>
              <Badge value={project.status} />
            </div>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {project.description || 'No description added for this project.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-5 text-sm">
            <div>
              <p className="text-xs text-slate-500">Project Manager</p>
              <p className="font-semibold text-slate-800 mt-0.5">{project.owner?.name}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Start Date</p>
              <p className="font-semibold text-slate-800 mt-0.5 flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {formatDate(project.startDate)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Deadline</p>
              <p className="font-semibold text-slate-800 mt-0.5">{formatDate(project.dueDate)}</p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="font-medium text-slate-700">Overall Completion</span>
            <span className="font-semibold text-indigo-600">
              {project.completedTasks}/{project.totalTasks} tasks completed ({project.progress}%)
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${project.progress}%` }}
            />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tasks List */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <CheckSquare className="h-5 w-5 text-indigo-600" />
              Project Tasks ({tasks.length})
            </h3>
            <Link to="/tasks" className="text-xs font-semibold text-indigo-600 hover:underline">
              Manage Tasks →
            </Link>
          </div>
          {tasks.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">No tasks created in this project yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {tasks.map((task) => (
                <li key={task._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{task.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Assignee: {task.assignedTo?.name || 'Unassigned'} •{' '}
                      <span className={isTaskOverdue(task) ? 'text-rose-600 font-medium' : ''}>
                        Due {formatDate(task.dueDate)}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge value={task.priority} />
                    <Badge value={task.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Members & Issues */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 mb-4">
              <Users className="h-5 w-5 text-indigo-600" />
              Team Members ({project.members?.length || 0})
            </h3>
            <ul className="space-y-3">
              {(project.members || []).map((m) => (
                <li key={m.user?._id} className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={m.user?.name} color={m.user?.avatarColor} size="sm" />
                    <div>
                      <p className="text-sm font-medium text-slate-800">{m.user?.name}</p>
                      <p className="text-xs text-slate-500">{m.user?.jobTitle || m.user?.email}</p>
                    </div>
                  </div>
                  <Badge value={m.role} />
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <Bug className="h-5 w-5 text-rose-600" />
                Reported Issues ({issues.length})
              </h3>
              <Link to="/issues" className="text-xs font-semibold text-indigo-600 hover:underline">
                View All →
              </Link>
            </div>
            {issues.length === 0 ? (
              <p className="text-sm text-slate-500">No issues reported for this project.</p>
            ) : (
              <ul className="space-y-3">
                {issues.slice(0, 5).map((issue) => (
                  <li key={issue._id} className="rounded-xl bg-slate-50 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-slate-800">{issue.title}</p>
                      <Badge value={issue.severity} />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
                      <span>By {issue.reportedBy?.name}</span>
                      <Badge value={issue.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
