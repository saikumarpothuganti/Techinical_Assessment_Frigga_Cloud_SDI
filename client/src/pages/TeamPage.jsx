import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users, UserPlus, Trash2, Shield } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ROLES } from '../utils/constants';
import { canUserManageProject, getErrorMessage } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import EmptyState from '../components/EmptyState';
import Badge from '../components/Badge';
import Avatar from '../components/Avatar';
import ConfirmDialog from '../components/ConfirmDialog';

export default function TeamPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(searchParams.get('project') || '');
  const [members, setMembers] = useState([]);
  const [owner, setOwner] = useState(null);
  const [allUsers, setAllUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newUserId, setNewUserId] = useState('');
  const [newRole, setNewRole] = useState(ROLES.DEVELOPER);
  const [adding, setAdding] = useState(false);

  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [projRes, usersRes] = await Promise.all([
        api.get('/projects', { params: { limit: 50 } }),
        api.get('/users'),
      ]);
      const projList = projRes.data.projects || [];
      setProjects(projList);
      setAllUsers(usersRes.data.users || []);

      if (projList.length > 0) {
        const requested = searchParams.get('project');
        const valid = projList.find((p) => p._id === requested);
        setSelectedProjectId(valid ? valid._id : projList[0]._id);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load team workspace.'));
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const loadProjectMembers = useCallback(async (projectId) => {
    if (!projectId) return;
    try {
      const { data } = await api.get(`/projects/${projectId}/members`);
      setMembers(data.members || []);
      setOwner(data.owner || null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to load project members.'), 'error');
    }
  }, [showToast]);

  useEffect(() => {
    if (selectedProjectId) {
      loadProjectMembers(selectedProjectId);
    }
  }, [selectedProjectId, loadProjectMembers]);

  const activeProject = useMemo(
    () => projects.find((p) => p._id === selectedProjectId),
    [projects, selectedProjectId]
  );

  const canManage = canUserManageProject(user, activeProject);

  const handleProjectChange = (pid) => {
    setSelectedProjectId(pid);
    setSearchParams({ project: pid });
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newUserId || !selectedProjectId) return;
    setAdding(true);
    try {
      await api.post(`/projects/${selectedProjectId}/members`, {
        userId: newUserId,
        role: newRole,
      });
      showToast('Team member updated.', 'success');
      setNewUserId('');
      loadProjectMembers(selectedProjectId);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to add member.'), 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleRemoveMember = async () => {
    if (!removeTarget || !selectedProjectId) return;
    setRemoving(true);
    try {
      await api.delete(`/projects/${selectedProjectId}/members/${removeTarget.user._id}`);
      showToast(`${removeTarget.user.name} removed from project.`, 'success');
      setRemoveTarget(null);
      loadProjectMembers(selectedProjectId);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to remove member.'), 'error');
    } finally {
      setRemoving(false);
    }
  };

  const handleGlobalRoleChange = async (userId, role) => {
    try {
      await api.put(`/users/${userId}`, { role });
      setAllUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, role } : u)));
      showToast('User system role updated.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update user role.'), 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading team management..." />;
  if (error) return <ErrorAlert message={error} onRetry={loadInitial} />;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Team Management</h2>
          <p className="text-sm text-slate-500">
            Manage project members, assign roles, and review task workloads.
          </p>
        </div>

        {projects.length > 0 && (
          <select
            value={selectedProjectId}
            onChange={(e) => handleProjectChange(e.target.value)}
            aria-label="Select project for team management"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
          >
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No projects available"
          description="Create or join a project to manage team members and task assignments."
        />
      ) : (
        <>
          {canManage && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-3">
                <UserPlus className="h-4 w-4 text-indigo-600" />
                Add or Update Project Member
              </h3>
              <form onSubmit={handleAddMember} className="flex flex-col sm:flex-row gap-3">
                <select
                  value={newUserId}
                  onChange={(e) => setNewUserId(e.target.value)}
                  aria-label="Select user to add"
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  required
                >
                  <option value="">Select team member...</option>
                  {allUsers.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.email}) — {u.role}
                    </option>
                  ))}
                </select>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  aria-label="Select project role"
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                >
                  <option value={ROLES.DEVELOPER}>Developer</option>
                  <option value={ROLES.PROJECT_MANAGER}>Project Manager</option>
                </select>
                <button
                  type="submit"
                  disabled={adding || !newUserId}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {adding ? 'Saving...' : 'Add / Update'}
                </button>
              </form>
            </section>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {members.map((member) => {
              const isOwner = owner?._id === member.user?._id;
              return (
                <article
                  key={member.user?._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={member.user?.name}
                          color={member.user?.avatarColor}
                          size="md"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-semibold text-slate-900">
                              {member.user?.name}
                            </h4>
                            {isOwner && (
                              <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                                Owner
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">{member.user?.email}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Badge value={member.role} />
                        {canManage && !isOwner && (
                          <button
                            type="button"
                            onClick={() => setRemoveTarget(member)}
                            aria-label={`Remove ${member.user?.name}`}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100">
                      <p className="text-xs font-medium text-slate-500 mb-2">
                        Assigned Tasks ({member.assignedTasksCount || 0} total •{' '}
                        {member.completedTasksCount || 0} completed)
                      </p>
                      {!member.assignedTasks?.length ? (
                        <p className="text-xs text-slate-400 italic">No tasks assigned in this project</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {member.assignedTasks.slice(0, 4).map((t) => (
                            <li
                              key={t._id}
                              className="flex items-center justify-between gap-2 text-xs bg-slate-50 rounded-lg px-2.5 py-1.5"
                            >
                              <span className="truncate text-slate-700 font-medium">{t.title}</span>
                              <Badge value={t.status} />
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Admin Global User Management */}
      {user?.role === ROLES.ADMIN && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="h-5 w-5 text-indigo-600" />
            <h3 className="text-base font-semibold text-slate-900">
              System User Directory (Admin Only)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Job Title</th>
                  <th className="px-4 py-3">System Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allUsers.map((u) => (
                  <tr key={u._id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{u.name}</td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3 text-slate-600">{u.jobTitle}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        aria-label={`Change system role for ${u.name}`}
                        onChange={(e) => handleGlobalRoleChange(u._id, e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        <option value={ROLES.ADMIN}>ADMIN</option>
                        <option value={ROLES.PROJECT_MANAGER}>PROJECT_MANAGER</option>
                        <option value={ROLES.DEVELOPER}>DEVELOPER</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ConfirmDialog
        isOpen={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleRemoveMember}
        loading={removing}
        title="Remove Team Member"
        message={`Remove ${removeTarget?.user?.name} from this project?`}
        confirmLabel="Remove Member"
      />
    </div>
  );
}
