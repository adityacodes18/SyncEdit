import type { PresenceUser } from '../../types';
import { Avatar } from '../ui/Avatar';

interface PresenceBarProps {
  users: PresenceUser[];
  typingNames: string[];
}

export const PresenceBar = ({ users, typingNames }: PresenceBarProps) => {
  return (
    <div className="flex items-center gap-3">
      <div className="flex -space-x-2">
        {users.slice(0, 5).map((u) => (
          <Avatar key={u.userId} name={u.name} avatar={u.avatar} size="sm" ringColor={u.color} />
        ))}
        {users.length > 5 && (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-hover-light dark:bg-surface-hover-dark text-xs font-medium text-muted-light dark:text-muted-dark ring-2 ring-white dark:ring-surface-dark">
            +{users.length - 5}
          </div>
        )}
      </div>
      {typingNames.length > 0 && (
        <p className="text-xs italic text-muted-light dark:text-muted-dark animate-fade-in">
          {typingNames.join(', ')} {typingNames.length === 1 ? 'is' : 'are'} typing…
        </p>
      )}
    </div>
  );
};
