import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  FolderKanban,
  Calendar,
  Users,
  Pencil,
  Trash2,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PROJECT_STATUSES, ROLES } from '../utils/constants';
import {
  canUserManageProject,
  formatDate,
  getErrorMessage,
  toInputDate,
} from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import EmptyState from '../components/EmptyState';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';

const INITIAL_FORM = {
  name: '',
  description: '',
  status: 'ACTIVE',
  startDate: '',
  dueDate: '',
  managerId: '',
};

export default function ProjectsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const canCreate = user?.role === ROLES.ADMIN || user?.role === ROLES.PROJECT_MANAGER;

  const fetchProjects = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 9 };
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'ALL') params.status = statusFilter;

      const { data } = await api.get('/projects', { params });
      setProjects(data.projects || []);
      setPagination(data.pagination || { page: 1, totalPages: 1 });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load projects.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchProjects(1);
  }, [fetchProjects]);

  useEffect(() => {
    if (user?.role === ROLES.ADMIN) {
      api
        .get('/users')
        .then((res) => setUsers(res.data.users || []))
        .catch(() => {});
    }
  }, [user?.role]);

  const openCreateModal = () => {
    setEditingProject(null);
    setForm(INITIAL_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (project) => {
    setEditingProject(project);
    setForm({
      name: project.name || '',
      description: project.description || '',
      status: project.status || 'ACTIVE',
      startDate: toInputDate(project.startDate),
      dueDate: toInputDate(project.dueDate),
      managerId: project.owner?._id || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim() || form.name.trim().length < 2) {
      setFormError('Project name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        status: form.status,
        startDate: form.startDate || undefined,
        dueDate: form.dueDate || null,
      };

      if (editingProject) {
        if (user?.role === ROLES.ADMIN && form.managerId) {
          payload.owner = form.managerId;
        }
        await api.put(`/projects/${editingProject._id}`, payload);
        showToast('Project updated successfully.', 'success');
      } else {
        if (user?.role === ROLES.ADMIN && form.managerId) {
          payload.managerId = form.managerId;
        }
        await api.post('/projects', payload);
        showToast('Project created successfully.', 'success');
      }

      setModalOpen(false);
      fetchProjects(pagination.page);
    } catch (err) {
      setFormError(getErrorMessage(err, 'Failed to save project.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/projects/${deleteTarget._id}`);
      showToast(`Project "${deleteTarget.name}" deleted.`, 'success');
      setDeleteTarget(null);
      fetchProjects(1);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete project.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Projects</h2>
          <p className="text-sm text-slate-500">
            Manage engineering initiatives, deadlines, and progress.
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New Project
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by name or description..."
            aria-label="Search projects"
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm focus:border-indigo-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter projects by status"
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500"
        >
          <option value="ALL">All Statuses</option>
          {PROJECT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorAlert message={error} onRetry={() => fetchProjects(1)} />}

      {loading ? (
        <LoadingSpinner label="Loading projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No matching projects"
          description={
            canCreate
              ? 'Create your first project to organize tasks, team members, and issues.'
              : 'You have not been assigned to any projects matching your filters yet.'
          }
          action={
            canCreate && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Create Project
              </button>
            )
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {projects.map((project) => {
              const manageable = canUserManageProject(user, project);
              return (
                <article
                  key={project._id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-indigo-200 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/projects/${project._id}`}
                        className="text-base font-semibold text-slate-900 hover:text-indigo-600 line-clamp-1"
                      >
                        {project.name}
                      </Link>
                      <Badge value={project.status} />
                    </div>
                    <p className="mt-2 text-sm text-slate-600 line-clamp-2 min-h-[2.5rem]">
                      {project.description || 'No description provided.'}
                    </p>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span>Progress</span>
                        <span className="font-semibold text-slate-700">
                          {project.completedTasks || 0}/{project.totalTasks || 0} tasks (
                          {project.progress || 0}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-600"
                          style={{ width: `${project.progress || 0}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {project.members?.length || 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(project.dueDate)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <Link
                        to={`/projects/${project._id}`}
                        className="rounded-lg px-2.5 py-1 font-medium text-indigo-600 hover:bg-indigo-50"
                      >
                        Details
                      </Link>
                      {manageable && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(project)}
                            aria-label={`Edit ${project.name}`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(project)}
                            aria-label={`Delete ${project.name}`}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(newPage) => fetchProjects(newPage)}
          />
        </>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProject ? 'Edit Project' : 'Create New Project'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && <ErrorAlert message={formError} />}
          <div>
            <label htmlFor="proj-name" className="block text-sm font-medium text-slate-700 mb-1">
              Project Name *
            </label>
            <input
              id="proj-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Customer Billing Portal"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500"
              required
            />
          </div>

          <div>
            <label htmlFor="proj-desc" className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              id="proj-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Outline project scope and goals..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="proj-status" className="block text-sm font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                id="proj-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500"
              >
                {PROJECT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="proj-due" className="block text-sm font-medium text-slate-700 mb-1">
                Due Date
              </label>
              <input
                id="proj-due"
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500"
              />
            </div>
          </div>

          {user?.role === ROLES.ADMIN && (
            <div>
              <label htmlFor="proj-manager" className="block text-sm font-medium text-slate-700 mb-1">
                Assign Project Manager
              </label>
              <select
                id="proj-manager"
                value={form.managerId}
                onChange={(e) => setForm({ ...form, managerId: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500"
              >
                <option value="">Default (Current User)</option>
                {users
                  .filter((u) => u.role === ROLES.ADMIN || u.role === ROLES.PROJECT_MANAGER)
                  .map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingProject ? 'Update Project' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Project"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? All tasks and issues inside this project will also be permanently deleted.`}
        confirmLabel="Delete Project"
      />
    </div>
  );
}
