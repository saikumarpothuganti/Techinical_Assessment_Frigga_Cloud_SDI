import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Bug, Pencil, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ISSUE_SEVERITIES, ISSUE_STATUSES } from '../utils/constants';
import { canUserManageProject, formatDate, getErrorMessage } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import EmptyState from '../components/EmptyState';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

const EMPTY_ISSUE = {
  title: '',
  description: '',
  project: '',
  severity: 'MEDIUM',
  status: 'OPEN',
  assignedTo: '',
  resolutionNotes: '',
};

export default function IssuesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [issues, setIssues] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [projectFilter, setProjectFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingIssue, setEditingIssue] = useState(null);
  const [form, setForm] = useState(EMPTY_ISSUE);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { limit: 50 };
      if (search.trim()) params.search = search.trim();
      if (severityFilter !== 'ALL') params.severity = severityFilter;
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (projectFilter !== 'ALL') params.project = projectFilter;

      const [issuesRes, projRes] = await Promise.all([
        api.get('/issues', { params }),
        api.get('/projects', { params: { limit: 50 } }),
      ]);
      setIssues(issuesRes.data.issues || []);
      setProjects(projRes.data.projects || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load issues.'));
    } finally {
      setLoading(false);
    }
  }, [search, severityFilter, statusFilter, projectFilter]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const selectedProjectMembers = useMemo(() => {
    const proj = projects.find((p) => p._id === form.project);
    if (!proj) return [];
    return (proj.members || []).map((m) => m.user).filter(Boolean);
  }, [projects, form.project]);

  const selectedProjectObj = useMemo(
    () => projects.find((p) => p._id === form.project),
    [projects, form.project]
  );

  const canAssignInForm = canUserManageProject(user, selectedProjectObj);

  const openReportModal = () => {
    setEditingIssue(null);
    setForm({
      ...EMPTY_ISSUE,
      project: projects[0]?._id || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (issue) => {
    setEditingIssue(issue);
    setForm({
      title: issue.title || '',
      description: issue.description || '',
      project: issue.project?._id || '',
      severity: issue.severity || 'MEDIUM',
      status: issue.status || 'OPEN',
      assignedTo: issue.assignedTo?._id || '',
      resolutionNotes: issue.resolutionNotes || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.title.trim() || form.title.trim().length < 3) {
      setFormError('Issue title must be at least 3 characters.');
      return;
    }
    if (!form.description.trim()) {
      setFormError('Issue description is required.');
      return;
    }
    if (!form.project) {
      setFormError('Please select a project.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        project: form.project,
        severity: form.severity,
        status: form.status,
      };

      if (canAssignInForm) {
        payload.assignedTo = form.assignedTo || null;
      }

      if (editingIssue) {
        payload.resolutionNotes = form.resolutionNotes.trim();
        await api.put(`/issues/${editingIssue._id}`, payload);
        showToast('Issue updated successfully.', 'success');
      } else {
        await api.post('/issues', payload);
        showToast('Issue reported successfully.', 'success');
      }

      setModalOpen(false);
      loadIssues();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Unable to save issue.'));
    } finally {
      setSaving(false);
    }
  };

  const handleQuickResolve = async (issue) => {
    try {
      await api.patch(`/issues/${issue._id}/status`, {
        status: 'RESOLVED',
      });
      showToast(`Issue "${issue.title}" marked as resolved.`, 'success');
      loadIssues();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not resolve issue.'), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/issues/${deleteTarget._id}`);
      showToast('Issue deleted.', 'success');
      setDeleteTarget(null);
      loadIssues();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete issue.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const canModify = (issue) => {
    if (canUserManageProject(user, issue.project)) return true;
    const reporterId = issue.reportedBy?._id || issue.reportedBy;
    const assigneeId = issue.assignedTo?._id || issue.assignedTo;
    return reporterId === user?._id || assigneeId === user?._id;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Issue Tracker</h2>
          <p className="text-sm text-slate-500">
            Report bugs, track severity, assign owners, and log resolutions.
          </p>
        </div>
        {projects.length > 0 && (
          <button
            type="button"
            onClick={openReportModal}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Report Issue
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search issues..."
            aria-label="Search issues"
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm"
          />
        </div>
        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          aria-label="Filter issues by project"
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700"
        >
          <option value="ALL">All Projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          aria-label="Filter issues by severity"
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700"
        >
          <option value="ALL">All Severities</option>
          {ISSUE_SEVERITIES.map((sev) => (
            <option key={sev} value={sev}>
              {sev}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter issues by status"
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700"
        >
          <option value="ALL">All Statuses</option>
          {ISSUE_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorAlert message={error} onRetry={loadIssues} />}

      {loading ? (
        <LoadingSpinner label="Loading issues..." />
      ) : issues.length === 0 ? (
        <EmptyState
          icon={Bug}
          title="No issues found"
          description="No issues match your current filters."
        />
      ) : (
        <div className="space-y-3">
          {issues.map((issue) => {
            const editable = canModify(issue);
            const deletable = canUserManageProject(user, issue.project);
            return (
              <article
                key={issue._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">{issue.title}</h3>
                      <Badge value={issue.severity} />
                      <Badge value={issue.status} />
                    </div>
                    <p className="text-sm text-slate-600">{issue.description}</p>
                    {issue.resolutionNotes && (
                      <p className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800">
                        <span className="font-semibold">Resolution:</span> {issue.resolutionNotes}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-slate-500">
                      <span>Project: {issue.project?.name}</span>
                      <span>Reported by: {issue.reportedBy?.name}</span>
                      <span>
                        Assigned to: {issue.assignedTo?.name || 'Unassigned'}
                      </span>
                      <span>Created: {formatDate(issue.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {editable && issue.status !== 'RESOLVED' && issue.status !== 'CLOSED' && (
                      <button
                        type="button"
                        onClick={() => handleQuickResolve(issue)}
                        className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        Resolve
                      </button>
                    )}
                    {editable && (
                      <button
                        type="button"
                        onClick={() => openEditModal(issue)}
                        aria-label={`Edit ${issue.title}`}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}
                    {deletable && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(issue)}
                        aria-label={`Delete ${issue.title}`}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingIssue ? 'Edit Issue' : 'Report New Issue'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && <ErrorAlert message={formError} />}
          <div>
            <label htmlFor="issue-title" className="block text-sm font-medium text-slate-700 mb-1">
              Issue Title *
            </label>
            <input
              id="issue-title"
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., JWT cookie rejected on Safari"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label htmlFor="issue-desc" className="block text-sm font-medium text-slate-700 mb-1">
              Description *
            </label>
            <textarea
              id="issue-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Steps to reproduce, expected vs actual behavior..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="issue-project"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Project *
              </label>
              <select
                id="issue-project"
                value={form.project}
                disabled={Boolean(editingIssue)}
                onChange={(e) => setForm({ ...form, project: e.target.value, assignedTo: '' })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-100"
              >
                <option value="">Select project</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="issue-severity"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Severity
              </label>
              <select
                id="issue-severity"
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              >
                {ISSUE_SEVERITIES.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="issue-status" className="block text-sm font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                id="issue-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              >
                {ISSUE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            {canAssignInForm && (
              <div>
                <label
                  htmlFor="issue-assignee"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Assign To
                </label>
                <select
                  id="issue-assignee"
                  value={form.assignedTo}
                  onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                >
                  <option value="">Unassigned</option>
                  {selectedProjectMembers.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {editingIssue && (
            <div>
              <label
                htmlFor="issue-notes"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Resolution Notes
              </label>
              <textarea
                id="issue-notes"
                rows={2}
                value={form.resolutionNotes}
                onChange={(e) => setForm({ ...form, resolutionNotes: e.target.value })}
                placeholder="Summarize root cause and fix..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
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
              {saving ? 'Saving...' : editingIssue ? 'Update Issue' : 'Submit Issue'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Issue"
        message={`Are you sure you want to delete issue "${deleteTarget?.title}"?`}
        confirmLabel="Delete Issue"
      />
    </div>
  );
}
