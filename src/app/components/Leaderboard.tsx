"use client";
import React, { useEffect, useState, useMemo } from 'react';
import { Trophy, Star, Zap, TrendingUp, Flame, ChevronRight } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

const renderIcon = (position: number) => {
    const icons = [
        { icon: <Trophy size={20} className="text-yellow-500" />, color: 'bg-yellow-100' },
        { icon: <Trophy size={20} className="text-gray-400" />, color: 'bg-gray-100' },
        { icon: <Trophy size={20} className="text-amber-600" />, color: 'bg-amber-100' },
    ];
    const item = icons[position] || { icon: <Star size={20} className="text-gray-300" />, color: 'bg-gray-50' };
    return <div className={`w-8 h-8 rounded-full flex items-center justify-center ${item.color}`}>{item.icon}</div>;
};

interface LeaderboardEntry {
  user_id: string;
  name: string;
  points: number;
}

interface DisplayEntry extends LeaderboardEntry {
  achievement: { icon: React.ComponentType<{size: number, className: string}>; text: string; days: number | null };
  colorClass: string;
}

interface Props {
  limit?: number;
}

export default function Leaderboard({ limit = 10 }: Props) {
  const [board, setBoard] = useState<LeaderboardEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      const { data, error } = await supabase.functions.invoke('leaderboard', { body: { limit } });
      if (error) {
        setError(error.message);
      } else {
        setBoard(data.leaderboard);
      }
      setLoading(false);
    };
    fetchLeaderboard();
  }, [limit]);

  const displayData: DisplayEntry[] = useMemo(() => {
    const data = board.length > 0 ? board : [];
    const achievements = [
      { icon: Flame, text: 'On fire!', days: Math.floor(Math.random() * 10) + 3 },
      { icon: Zap, text: 'Streak', days: Math.floor(Math.random() * 7) + 2 },
      { icon: TrendingUp, text: 'Rising', days: null },
      { icon: Star, text: 'Star Player', days: null },
    ];
    const colors = ['text-green-500', 'text-blue-500', 'text-purple-500', 'text-pink-500'];
    return data.map((entry, index) => ({
      ...entry,
      achievement: achievements[index % achievements.length],
      colorClass: colors[index % colors.length],
    }));
  }, [board]);
  
  if (loading) {
    return (
      <div className="bg-white shadow rounded-lg p-6 min-h-64 flex items-center justify-center">
        <div className="text-gray-400">Loading leaderboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <div className="text-red-500 text-center">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="bg-white shadow rounded-lg overflow-hidden relative">
      <div className="bg-gradient-to-r from-blue-300 via-teal-300 to-green-300 p-5">
        <h3 className="text-xl font-bold text-blue-800 flex items-center gap-2">
          <Trophy size={22} className="text-blue-700" /> 
          <span className="tracking-wide">Community Board</span>
        </h3>
      </div>
      <div className="px-4 pt-2 pb-4">
        <div className="space-y-1">
          {displayData.map((entry, index) => {
            const IconComponent = entry.achievement.icon;

            // --- THIS IS THE SAFETY CHECK ---
            // It prevents the app from crashing if an icon is missing for any reason.
            if (!IconComponent) {
              console.error("Error: The icon for an achievement is missing. Problematic entry:", entry);
              return null; // Skip rendering this broken item
            }
            
            return (
              <div key={entry.user_id} className="flex items-center justify-between p-3 rounded-lg transition-all duration-300 hover:bg-gray-50">
                <div className="flex items-center gap-4">
                  {renderIcon(index)}
                  <div>
                    <span className="font-semibold text-gray-800">{entry.name}</span>
                    <div className="flex items-center gap-1 text-xs mt-1">
                      <span className={`flex items-center gap-1 ${entry.colorClass}`}>
                        <IconComponent size={14} className="inline-block" />
                        <span>{entry.achievement.text}</span>
                      </span>
                      {entry.achievement.days && (
                        <span className="text-gray-500">· {entry.achievement.days} days</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="font-mono font-bold text-lg text-gray-700">{entry.points.toLocaleString()} pts</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}