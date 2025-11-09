import React from 'react';

interface RemoteCursor {
  userId: number;
  username: string;
  index: number;
  color: string;
}

interface RemoteCursorsProps {
  cursors: RemoteCursor[];
}

const RemoteCursors: React.FC<RemoteCursorsProps> = ({ cursors }) => {
  return (
    <>
      {cursors.map((cursor) => (
        <div
          key={cursor.userId}
          className="absolute pointer-events-none z-50"
          style={{
            left: `${cursor.index * 0.5}px`, // Approximate positioning
            top: '20px',
          }}
        >
          <div
            className="w-0.5 h-5 animate-pulse"
            style={{ backgroundColor: cursor.color }}
          />
          <div
            className="text-xs px-2 py-1 rounded shadow-lg whitespace-nowrap mt-1"
            style={{
              backgroundColor: cursor.color,
              color: 'white',
            }}
          >
            {cursor.username}
          </div>
        </div>
      ))}
    </>
  );
};

export default RemoteCursors;
