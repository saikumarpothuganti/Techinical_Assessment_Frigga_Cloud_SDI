const BADGE_VARIANTS = {
  // Task statuses
  TODO: 'bg-slate-100 text-slate-700 border-slate-200',
  IN_PROGRESS: 'bg-blue-50 text-blue-700 border-blue-200',
  IN_REVIEW: 'bg-amber-50 text-amber-700 border-amber-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  // Project statuses
  PLANNING: 'bg-purple-50 text-purple-700 border-purple-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ON_HOLD: 'bg-amber-50 text-amber-700 border-amber-200',
  ARCHIVED: 'bg-slate-100 text-slate-600 border-slate-200',
  // Priorities & Severities
  LOW: 'bg-slate-100 text-slate-700 border-slate-200',
  MEDIUM: 'bg-sky-50 text-sky-700 border-sky-200',
  HIGH: 'bg-orange-50 text-orange-700 border-orange-200',
  CRITICAL: 'bg-rose-50 text-rose-700 border-rose-200',
  // Issue statuses
  OPEN: 'bg-rose-50 text-rose-700 border-rose-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
  // Roles
  ADMIN: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  PROJECT_MANAGER: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  DEVELOPER: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const LABELS = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  IN_REVIEW: 'In Review',
  COMPLETED: 'Completed',
  ON_HOLD: 'On Hold',
  PROJECT_MANAGER: 'Project Manager',
};

export default function Badge({ value, className = '' }) {
  const style = BADGE_VARIANTS[value] || 'bg-slate-100 text-slate-700 border-slate-200';
  const label = LABELS[value] || value?.replace(/_/g, ' ');
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style} ${className}`}
    >
      {label}
    </span>
  );
}
