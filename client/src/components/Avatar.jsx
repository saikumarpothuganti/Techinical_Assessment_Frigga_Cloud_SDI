import { getInitials } from '../utils/formatters';

export default function Avatar({ name, color = '#4f46e5', size = 'md' }) {
  const sizeClasses = {
    sm: 'h-7 w-7 text-xs',
    md: 'h-9 w-9 text-sm',
    lg: 'h-12 w-12 text-base',
  }[size];

  return (
    <div
      className={`inline-flex items-center justify-center rounded-full font-semibold text-white shrink-0 select-none ${sizeClasses}`}
      style={{ backgroundColor: color || '#4f46e5' }}
      title={name}
    >
      {getInitials(name)}
    </div>
  );
}
