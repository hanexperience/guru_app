"use client";
import React, { useEffect, useState, useMemo } from 'react';
import { Trophy, Medal, Crown, Star, Zap, TrendingUp, Gift, Fire, ChevronRight } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

// --- Helper Components (No changes needed here) ---
const Confetti = () => { /* ... */ };
const renderIcon = (position: number) => { /* ... */ };

// --- Main Leaderboard Component ---
interface LeaderboardEntry {
  user_id: string;
  name: string;
  points: number;
}

interface DisplayEntry extends LeaderboardEntry {
  achievement: { icon: React.ComponentType<{size: number}>; text: string; days: number | null };
  colorClass: string;
}

interface Props {
  limit?: number;
}

export default function EnhancedLeaderboard({ limit = 10 }: Props) {
  const [board, setBoard] = useState<LeaderboardEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke('leaderboard', {
        body: { limit },
      });

      if (error) {
        setError(error.message);
        console.error("Error fetching leaderboard:", error);
      } else {
        setBoard(data.leaderboard);
      }
      setLoading(false);
    };

    fetchLeaderboard();
  }, [limit]);

  const displayData: DisplayEntry[] = useMemo(() => {
    const data = board.length > 0 ? board : [];
    
    // THE FIX IS HERE: Store the component itself (e.g., Fire), not the JSX element (<Fire />).
    const achievements = [
      { icon: Fire, text: 'On fire!', days: Math.floor(Math.random() * 10) + 3 },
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
        <div className="animate-pulse flex flex-col items-center gap-3">
          <Trophy className="text-gray-300 animate-bounce" size={32} />
          <div className="text-gray-400">Loading leaderboard...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <div className="text-red-500 text-center">
          <strong>Error loading leaderboard:</strong>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white shadow rounded-lg overflow-hidden relative">
      {/* Your JSX styles remain the same */}
      <style jsx>{`
        @keyframes fall {
          0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
          100% { transform: translateY(500px) rotate(360deg); opacity: 0; }
        }
        @keyframes glow {
          0% { box-shadow: 0 0 5px rgba(255,215,0,0.6); }
          50% { box-shadow: 0 0 20px rgba(255,215,0,0.8); }
          100% { box-shadow: 0 0 5px rgba(255,215,0,0.6); }
        }
      `}</style>
      
      {showConfetti && <Confetti />}
      
      <div className="bg-gradient-to-r from-blue-300 via-teal-300 to-green-300 p-5">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-bold text-blue-800 flex items-center gap-2">
            <Trophy size={22} className="text-blue-700" /> 
            <span className="tracking-wide">Achievement Board</span>
          </h3>
          <button className="bg-white bg-opacity-30 text-blue-800 text-sm flex items-center gap-1 px-3 py-1 rounded-full hover:bg-opacity-40 transition-all">
            View All <ChevronRight size={16} />
          </button>
        </div>
        <p className="text-blue-800 text-opacity-80 text-sm mt-1">See who's topping the charts!</p>
      </div>
      
      <div className="px-4 pt-2 pb-4">
        <div className="space-y-1">
          {displayData.length > 0 ? displayData.map((entry, index) => {
            const isTopPlayer = index === 0;

            const IconComponent = entry.achievement.icon;
            
            return (
              // FIX 3: Isolate hover effects to each row
              <div 
                key={entry.user_id} 
                className={`flex items-center justify-between p-3 rounded-lg transition-all duration-300 ${
                  index === 0 ? 'bg-gradient-to-r from-yellow-50 to-yellow-100 shadow-sm' : 
                  index === 1 ? 'bg-gradient-to-r from-slate-50 to-slate-100' : 
                  index === 2 ? 'bg-gradient-to-r from-amber-50 to-amber-100' : 
                  'hover:bg-gray-50'
                }`}
                style={isTopPlayer ? { animation: 'glow 2s infinite' } : {}}
                onMouseEnter={() => isTopPlayer && setShowConfetti(true)}
                onMouseLeave={() => isTopPlayer && setShowConfetti(false)}
              >
                <div className="flex items-center gap-4">
                  {renderIcon(index)}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-800">{entry.name}</span>
                    </div>
                    <div className="flex items-center gap-1 text-xs mt-1">
                      <span className={`flex items-center gap-1 ${entry.colorClass}`}>
                        {entry.achievement.icon}
                        <span>{entry.achievement.text}</span>
                      </span>
                      {entry.achievement.days && (
                        <span className="text-gray-500">
                          · {entry.achievement.days} day{entry.achievement.days !== 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="font-mono font-bold text-lg text-gray-700">
                  {entry.points.toLocaleString()} pts
                </div>
              </div>
            );
          }) : (
            <div className="text-center py-8 text-gray-500">
              No one is on the leaderboard yet. Be the first!
            </div>
          )}
        </div>
        
        <div className="mt-6 text-center">
          <button className="bg-gradient-to-r from-purple-600 to-blue-500 text-white px-4 py-2 rounded-full font-medium flex items-center gap-2 mx-auto hover:from-purple-700 hover:to-blue-600 transition-all">
            <Gift size={16} />
            <span>Join the Challenge</span>
          </button>
        </div>
      </div>
    </div>
  );
}