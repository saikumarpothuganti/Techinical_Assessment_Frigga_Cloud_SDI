export const formatDate = (dateValue) => {
  if (!dateValue) return 'No deadline';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const toInputDate = (dateValue) => {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
};

export const formatRelativeTime = (dateValue) => {
  if (!dateValue) return '';
  const diffSeconds = Math.floor((Date.now() - new Date(dateValue).getTime()) / 1000);
  if (diffSeconds < 60) return 'just now';
  const minutes = Math.floor(diffSeconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(dateValue);
};

export const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  return error?.response?.data?.message || error?.message || fallback;
};

export const isTaskOverdue = (task) => {
  if (!task?.dueDate || task.status === 'COMPLETED') return false;
  return new Date(task.dueDate) < new Date();
};

export const canUserManageProject = (user, project) => {
  if (!user || !project) return false;
  if (user.role === 'ADMIN') return true;
  const userId = user._id || user.id;
  const ownerId = project.owner?._id || project.owner;
  if (ownerId && ownerId.toString() === userId?.toString()) return true;
  if (user.role === 'PROJECT_MANAGER' && Array.isArray(project.members)) {
    return project.members.some(
      (m) => (m.user?._id || m.user)?.toString() === userId?.toString() && m.role === 'PROJECT_MANAGER'
    );
  }
  return false;
};
