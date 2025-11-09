import React from 'react';

interface ActiveUser {
  userId: number;
  username: string;
  email: string;
  color: string;
}

interface PresenceIndicatorProps {
  users: ActiveUser[];
  currentUserId?: number;
}

const PresenceIndicator: React.FC<PresenceIndicatorProps> = ({ users, currentUserId }) => {
  const colors = [
    '#3B82F6', // blue
    '#10B981', // green
    '#F59E0B', // yellow
    '#EF4444', // red
    '#8B5CF6', // purple
    '#EC4899', // pink
    '#14B8A6', // teal
  ];

  // Safety check: ensure users is an array
  const safeUsers = Array.isArray(users) ? users : [];

  return (
    <div className="flex items-center space-x-2">
      <div className="flex -space-x-2">
        {safeUsers.slice(0, 5).map((user, index) => {
          const color = colors[index % colors.length];
          const isCurrentUser = user.userId === currentUserId;
          
          return (
            <div
              key={user.userId}
              className="relative group"
              title={user.username}
            >
              <div
                className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-white text-sm font-semibold shadow-lg"
                style={{ backgroundColor: color }}
              >
                {user.username.charAt(0).toUpperCase()}
              </div>
              
              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                {user.username} {isCurrentUser && '(You)'}
              </div>
              
              {/* Online indicator */}
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 rounded-full border-2 border-white"></div>
            </div>
          );
        })}
      </div>
      
      {safeUsers.length > 5 && (
        <div className="text-sm text-gray-600 font-medium">
          +{safeUsers.length - 5} more
        </div>
      )}
      
      {safeUsers.length > 0 && (
        <div className="text-sm text-gray-600">
          {safeUsers.length} {safeUsers.length === 1 ? 'person' : 'people'} editing
        </div>
      )}
    </div>
  );
};

export default PresenceIndicator;
