import React, { useEffect, useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000';

interface LeaderboardEntry {
  user_id: string;
  name: string;
  points: number;
}

interface Props {
  limit?: number;
}

export default function Leaderboard({ limit = 10 }: Props) {
  const [board, setBoard] = useState<LeaderboardEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/points/leaderboard?limit=${limit}`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => setBoard(data.leaderboard))
      .catch(err => setError(err.message));
  }, [limit]);

  if (error) {
    return <div className="text-red-500 p-4">Error loading leaderboard: {error}</div>;
  }

  return (
    <div className="bg-white shadow rounded-lg p-4">
      <h3 className="text-lg font-semibold mb-2">Top {limit} Leaderboard</h3>
      <ol className="list-decimal pl-6 space-y-1">
        {board.map((u, i) => (
          <li key={u.user_id} className="flex justify-between">
            <span>{u.name}</span>
            <span className="font-mono">{u.points} pts</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
