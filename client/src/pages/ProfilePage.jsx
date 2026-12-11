import { useCallback, useEffect, useState } from 'react';
import { Lock, Save, CheckSquare } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, getErrorMessage, isTaskOverdue } from '../utils/formatters';
import Avatar from '../components/Avatar';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';

const AVATAR_COLORS = ['#4f46e5', '#0284c7', '#059669', '#d97706', '#dc2626', '#7c3aed'];

export default function ProfilePage() {
  const { user, updateLocalUser } = useAuth();
  const { showToast } = useToast();

  const [assignedTasks, setAssignedTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(true);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    jobTitle: user?.jobTitle || '',
    bio: user?.bio || '',
    avatarColor: user?.avatarColor || '#4f46e5',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPw, setSavingPw] = useState(false);
  const [pwError, setPwError] = useState('');

  const loadAssignedTasks = useCallback(async () => {
    if (!user?._id) return;
    setLoadingTasks(true);
    try {
      const { data } = await api.get(`/users/${user._id}`);
      setAssignedTasks(data.assignedTasks || []);
    } catch {
      // Non-fatal
    } finally {
      setLoadingTasks(false);
    }
  }, [user?._id]);

  useEffect(() => {
    loadAssignedTasks();
  }, [loadAssignedTasks]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileError('');
    if (!profileForm.name.trim() || profileForm.name.trim().length < 2) {
      setProfileError('Name must be at least 2 characters.');
      return;
    }

    setSavingProfile(true);
    try {
      const { data } = await api.put(`/users/${user._id}`, {
        name: profileForm.name.trim(),
        jobTitle: profileForm.jobTitle.trim(),
        bio: profileForm.bio.trim(),
        avatarColor: profileForm.avatarColor,
      });
      updateLocalUser(data.user);
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      setProfileError(getErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwError('');
    if (!pwForm.currentPassword || !pwForm.newPassword) {
      setPwError('Both current and new passwords are required.');
      return;
    }
    if (pwForm.newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }

    setSavingPw(true);
    try {
      await api.patch(`/users/${user._id}/password`, {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Password changed successfully.', 'success');
    } catch (err) {
      setPwError(getErrorMessage(err, 'Could not update password.'));
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={user?.name} color={profileForm.avatarColor} size="lg" />
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900">{user?.name}</h2>
              <Badge value={user?.role} />
            </div>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <p className="text-xs text-slate-400 mt-0.5">{user?.jobTitle}</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile Form */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Profile Information</h3>
          {profileError && (
            <div className="mb-4">
              <ErrorAlert message={profileError} />
            </div>
          )}
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div>
              <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label htmlFor="prof-title" className="block text-sm font-medium text-slate-700 mb-1">
                Job Title
              </label>
              <input
                id="prof-title"
                type="text"
                value={profileForm.jobTitle}
                onChange={(e) => setProfileForm({ ...profileForm, jobTitle: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="prof-bio" className="block text-sm font-medium text-slate-700 mb-1">
                Bio
              </label>
              <textarea
                id="prof-bio"
                rows={3}
                value={profileForm.bio}
                onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                placeholder="Share your engineering focus areas..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-700 mb-2">Avatar Color</span>
              <div className="flex items-center gap-2.5">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`Select color ${color}`}
                    onClick={() => setProfileForm({ ...profileForm, avatarColor: color })}
                    className={`h-7 w-7 rounded-full transition-transform ${
                      profileForm.avatarColor === color
                        ? 'ring-2 ring-offset-2 ring-indigo-600 scale-110'
                        : ''
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </section>

        {/* Change Password */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Lock className="h-4 w-4 text-indigo-600" />
            <h3 className="text-base font-semibold text-slate-900">Change Password</h3>
          </div>
          {pwError && (
            <div className="mb-4">
              <ErrorAlert message={pwError} />
            </div>
          )}
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label htmlFor="curr-pw" className="block text-sm font-medium text-slate-700 mb-1">
                Current Password
              </label>
              <input
                id="curr-pw"
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label htmlFor="new-pw" className="block text-sm font-medium text-slate-700 mb-1">
                New Password
              </label>
              <input
                id="new-pw"
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label htmlFor="conf-pw" className="block text-sm font-medium text-slate-700 mb-1">
                Confirm New Password
              </label>
              <input
                id="conf-pw"
                type="password"
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                required
              />
            </div>

            <button
              type="submit"
              disabled={savingPw}
              className="w-full rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {savingPw ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </section>
      </div>

      {/* Assigned Tasks */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <CheckSquare className="h-5 w-5 text-indigo-600" />
          <h3 className="text-base font-semibold text-slate-900">
            My Assigned Tasks ({assignedTasks.length})
          </h3>
        </div>
        {loadingTasks ? (
          <LoadingSpinner label="Loading assigned tasks..." />
        ) : assignedTasks.length === 0 ? (
          <p className="text-sm text-slate-500">You have no tasks assigned right now.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {assignedTasks.map((task) => (
              <li key={task._id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">{task.title}</p>
                  <p className="text-xs text-slate-500">
                    {task.project?.name} •{' '}
                    <span className={isTaskOverdue(task) ? 'text-rose-600 font-medium' : ''}>
                      Due {formatDate(task.dueDate)}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge value={task.priority} />
                  <Badge value={task.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
