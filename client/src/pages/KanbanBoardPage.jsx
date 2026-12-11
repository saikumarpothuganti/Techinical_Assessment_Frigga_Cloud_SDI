import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Columns3, GripVertical, Calendar } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { TASK_STATUSES, TASK_STATUS_LABELS } from '../utils/constants';
import {
  canUserManageProject,
  formatDate,
  getErrorMessage,
  isTaskOverdue,
} from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import Badge from '../components/Badge';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';

const COLUMN_ACCENTS = {
  TODO: 'border-t-slate-400',
  IN_PROGRESS: 'border-t-blue-500',
  IN_REVIEW: 'border-t-amber-500',
  COMPLETED: 'border-t-emerald-500',
};

export default function KanbanBoardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(searchParams.get('project') || 'ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { limit: 100 };
      if (selectedProject !== 'ALL') {
        params.project = selectedProject;
      }
      const [tasksRes, projRes] = await Promise.all([
        api.get('/tasks', { params }),
        api.get('/projects', { params: { limit: 50 } }),
      ]);
      setTasks(tasksRes.data.tasks || []);
      setProjects(projRes.data.projects || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load Kanban board.'));
    } finally {
      setLoading(false);
    }
  }, [selectedProject]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const handleProjectFilterChange = (value) => {
    setSelectedProject(value);
    if (value === 'ALL') {
      setSearchParams({});
    } else {
      setSearchParams({ project: value });
    }
  };

  const canMoveTask = useCallback(
    (task) => {
      if (canUserManageProject(user, task.project)) return true;
      const assigneeId = task.assignedTo?._id || task.assignedTo;
      return Boolean(assigneeId && assigneeId === user?._id);
    },
    [user]
  );

  const moveTaskToColumn = async (taskId, targetStatus) => {
    const existing = tasks.find((t) => t._id === taskId);
    if (!existing || existing.status === targetStatus) return;

    if (!canMoveTask(existing)) {
      showToast('You can only move tasks assigned to you or in projects you manage.', 'error');
      return;
    }

    const previousTasks = [...tasks];
    setUpdatingId(taskId);
    setTasks((prev) =>
      prev.map((t) => (t._id === taskId ? { ...t, status: targetStatus } : t))
    );

    try {
      await api.patch(`/tasks/${taskId}/status`, { status: targetStatus });
      showToast(`Moved "${existing.title}" to ${TASK_STATUS_LABELS[targetStatus]}.`, 'success');
    } catch (err) {
      setTasks(previousTasks);
      showToast(getErrorMessage(err, 'Could not move task. Reverted.'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const groupedTasks = useMemo(() => {
    return TASK_STATUSES.reduce((acc, status) => {
      acc[status] = tasks.filter((t) => t.status === status);
      return acc;
    }, {});
  }, [tasks]);

  const handleDragStart = (e, task) => {
    if (!canMoveTask(task)) {
      e.preventDefault();
      return;
    }
    setDraggedTaskId(task._id);
    e.dataTransfer.setData('text/plain', task._id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e, status) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    setDraggedTaskId(null);
    setDragOverColumn(null);
    if (taskId) {
      moveTaskToColumn(taskId, status);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Kanban Board</h2>
          <p className="text-sm text-slate-500">
            Drag and drop tasks across workflow stages or use the stage selector.
          </p>
        </div>

        <select
          value={selectedProject}
          onChange={(e) => handleProjectFilterChange(e.target.value)}
          aria-label="Filter Kanban board by project"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
        >
          <option value="ALL">All Accessible Projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorAlert message={error} onRetry={loadBoard} />}

      {loading ? (
        <LoadingSpinner label="Loading Kanban board..." />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={Columns3}
          title="No tasks on this board"
          description="Create tasks in the Tasks page or select a different project filter."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {TASK_STATUSES.map((status) => {
            const colTasks = groupedTasks[status] || [];
            const isOver = dragOverColumn === status;
            return (
              <section
                key={status}
                aria-label={`${TASK_STATUS_LABELS[status]} column`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverColumn(status);
                }}
                onDragLeave={() => setDragOverColumn(null)}
                onDrop={(e) => handleDrop(e, status)}
                className={`rounded-2xl border border-slate-200 border-t-4 ${COLUMN_ACCENTS[status]} bg-slate-100/80 p-3.5 min-h-[26rem] transition-colors ${
                  isOver ? 'ring-2 ring-indigo-400 bg-indigo-50/50' : ''
                }`}
              >
                <div className="flex items-center justify-between px-1 mb-3">
                  <h3 className="text-sm font-semibold text-slate-800">
                    {TASK_STATUS_LABELS[status]}
                  </h3>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 shadow-sm">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {colTasks.map((task) => {
                    const movable = canMoveTask(task);
                    const overdue = isTaskOverdue(task);
                    return (
                      <div
                        key={task._id}
                        draggable={movable}
                        onDragStart={(e) => handleDragStart(e, task)}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverColumn(null);
                        }}
                        className={`rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition-all ${
                          movable ? 'cursor-grab active:cursor-grabbing hover:border-indigo-300' : ''
                        } ${updatingId === task._id ? 'opacity-60' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[11px] font-medium text-indigo-600 truncate">
                            {task.project?.name}
                          </span>
                          {movable && <GripVertical className="h-4 w-4 text-slate-300 shrink-0" />}
                        </div>

                        <h4 className="mt-1 text-sm font-semibold text-slate-900 leading-snug">
                          {task.title}
                        </h4>

                        {task.description && (
                          <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                            {task.description}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <Badge value={task.priority} />
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] ${
                              overdue ? 'font-semibold text-rose-600' : 'text-slate-500'
                            }`}
                          >
                            <Calendar className="h-3 w-3" />
                            {formatDate(task.dueDate)}
                          </span>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {task.assignedTo ? (
                              <>
                                <Avatar
                                  name={task.assignedTo.name}
                                  color={task.assignedTo.avatarColor}
                                  size="sm"
                                />
                                <span className="text-xs text-slate-600 truncate">
                                  {task.assignedTo.name}
                                </span>
                              </>
                            ) : (
                              <span className="text-xs text-slate-400 italic">Unassigned</span>
                            )}
                          </div>

                          {movable && (
                            <select
                              aria-label={`Move ${task.title} to status`}
                              value={task.status}
                              onChange={(e) => moveTaskToColumn(task._id, e.target.value)}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700"
                            >
                              {TASK_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {TASK_STATUS_LABELS[st]}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
