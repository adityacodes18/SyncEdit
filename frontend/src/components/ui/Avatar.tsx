import clsx from 'clsx';

interface AvatarProps {
  name: string;
  avatar?: string | null;
  size?: 'xs' | 'sm' | 'md';
  ringColor?: string;
  className?: string;
}

const sizeClasses = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
};

const PALETTE = ['#4A63E8', '#EA562F', '#16A34A', '#D97706', '#8A5CF6', '#0EA5E9'];

const colorForName = (name: string) => {
  const hash = Array.from(name).reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return PALETTE[hash % PALETTE.length];
};

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

export const Avatar = ({ name, avatar, size = 'sm', ringColor, className }: AvatarProps) => {
  if (avatar) {
    return (
      <img
        src={avatar}
        alt={name}
        className={clsx('rounded-full object-cover flex-shrink-0', sizeClasses[size], className)}
        style={ringColor ? { boxShadow: `0 0 0 2px ${ringColor}` } : undefined}
      />
    );
  }

  return (
    <div
      className={clsx(
        'flex items-center justify-center rounded-full font-semibold text-white flex-shrink-0',
        sizeClasses[size],
        className
      )}
      style={{
        backgroundColor: colorForName(name),
        boxShadow: ringColor ? `0 0 0 2px ${ringColor}` : undefined,
      }}
      title={name}
    >
      {initials(name) || '?'}
    </div>
  );
};
