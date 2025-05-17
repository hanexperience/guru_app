import React, { useEffect, useState } from 'react';
import { Trophy, Medal, Award, ChevronRight, Crown, Star, Zap, TrendingUp, Gift, FireExtinguisher } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000';

interface LeaderboardEntry {
  user_id: string;
  name: string;
  points: number;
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
    setLoading(true);
    fetch(`${API_URL}/points/leaderboard?limit=${limit}`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        setBoard(data.leaderboard);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [limit]);

  // Mock data for preview if needed
  const mockData = [
    { user_id: "1", name: "Emma Johnson", points: 1250 },
    { user_id: "2", name: "Daniel Smith", points: 980 },
    { user_id: "3", name: "Olivia Brown", points: 875 },
    { user_id: "4", name: "James Wilson", points: 720 },
    { user_id: "5", name: "Sophia Davis", points: 690 },
    { user_id: "6", name: "William Taylor", points: 650 },
    { user_id: "7", name: "Isabella Martinez", points: 620 },
    { user_id: "8", name: "Benjamin Anderson", points: 590 },
    { user_id: "9", name: "Mia Thomas", points: 560 },
    { user_id: "10", name: "Jacob Garcia", points: 520 },
  ];
  
  // Use either real data or mock data
  const displayData = board.length > 0 ? board : loading ? [] : mockData;

  // Function to get a random color for streaks and badges
  const getRandomColor = (index) => {
    const colors = [
      'text-green-500', 'text-blue-500', 'text-purple-500', 
      'text-pink-500', 'text-indigo-500', 'text-cyan-500'
    ];
    return colors[index % colors.length];
  };

  // Generate a random streak/achievements for users
  const getRandomAchievement = (index) => {
    const achievements = [
      { icon: <FireExtinguisher size={16} />, text: 'On fire!', days: Math.floor(Math.random() * 10) + 3 },
      { icon: <Zap size={16} />, text: 'Streak', days: Math.floor(Math.random() * 7) + 2 },
      { icon: <TrendingUp size={16} />, text: 'Rising', days: null },
      { icon: <Star size={16} />, text: 'Star chef', days: null }
    ];
    return achievements[index % achievements.length];
  };

  const renderIcon = (position) => {
    switch (position) {
      case 0:
        return (
          <div className="relative">
            <div className="absolute -top-2 -left-2 animate-ping opacity-70">
              <Star size={8} className="text-yellow-400" />
            </div>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-yellow-300 to-yellow-500 flex items-center justify-center shadow-md">
              <Crown size={20} className="text-white" />
            </div>
          </div>
        );
      case 1:
        return (
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center shadow-sm">
            <Medal size={18} className="text-white" />
          </div>
        );
      case 2:
        return (
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-600 to-amber-800 flex items-center justify-center shadow-sm">
            <Medal size={18} className="text-white" />
          </div>
        );
      default:
        return (
          <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center text-xs font-bold text-gray-600 shadow-sm">
            {position + 1}
          </div>
        );
    }
  };

  // Generate confetti effect
  const Confetti = () => {
    return (
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(30)].map((_, i) => {
          const randomLeft = Math.random() * 100;
          const randomDelay = Math.random() * 2;
          const randomSize = Math.random() * 8 + 6;
          const colors = ['bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500', 'bg-purple-500'];
          const color = colors[Math.floor(Math.random() * colors.length)];
          
          return (
            <div 
              key={i}
              className={`absolute ${color} rounded-sm`}
              style={{
                left: `${randomLeft}%`,
                top: '-20px',
                width: `${randomSize}px`,
                height: `${randomSize}px`,
                animation: `fall 3s linear ${randomDelay}s infinite`,
                transform: `rotate(${Math.random() * 360}deg)`
              }}
            />
          );
        })}
      </div>
    );
  };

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
        <div className="text-red-500 flex items-center justify-center">
          <span>Error loading leaderboard: {error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white shadow rounded-lg overflow-hidden relative">
      <style jsx>{`
        @keyframes fall {
          0% { transform: translateY(0) rotate(0deg); }
          100% { transform: translateY(700px) rotate(360deg); }
        }
        @keyframes glow {
          0% { box-shadow: 0 0 5px rgba(255,215,0,0.6); }
          50% { box-shadow: 0 0 20px rgba(255,215,0,0.8); }
          100% { box-shadow: 0 0 5px rgba(255,215,0,0.6); }
        }
        .shine-effect {
          position: relative;
          overflow: hidden;
        }
        .shine-effect::after {
          content: '';
          position: absolute;
          top: -50%;
          left: -50%;
          width: 200%;
          height: 200%;
          background: linear-gradient(
            to right, 
            rgba(255,255,255,0) 0%,
            rgba(255,255,255,0.3) 50%,
            rgba(255,255,255,0) 100%
          );
          transform: rotate(30deg);
          animation: shine 3s infinite;
        }
        @keyframes shine {
          0% { transform: scale(0) rotate(30deg); opacity: 0; }
          50% { transform: scale(1) rotate(30deg); opacity: 0.3; }
          100% { transform: scale(5) rotate(30deg); opacity: 0; }
        }
        .animate-crown {
          animation: crown 2s infinite;
        }
        @keyframes crown {
          0%, 100% { transform: rotate(-5deg); }
          50% { transform: rotate(5deg); }
        }
      `}</style>
      
      {showConfetti && <Confetti />}
      
      <div className="bg-gradient-to-r from-blue-300 via-teal-300 to-green-300 p-5 shine-effect">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-bold text-blue-800 flex items-center gap-2">
            <Trophy size={22} className="text-blue-700 animate-pulse" /> 
            <span className="tracking-wide">Achievement Board</span>
          </h3>
          <button className="bg-white bg-opacity-30 text-blue-800 text-sm flex items-center gap-1 px-3 py-1 rounded-full hover:bg-opacity-40 transition-all">
            View All <ChevronRight size={16} />
          </button>
        </div>
        <p className="text-blue-800 text-opacity-80 text-sm mt-1">Compete and earn rewards!</p>
      </div>
      
      <div className="px-4 pt-2 pb-4">
        <div className="space-y-1">
          {displayData.map((entry, index) => {
            const achievement = getRandomAchievement(index);
            const colorClass = getRandomColor(index);
            
            return (
              <div 
                key={entry.user_id} 
                className={`flex items-center justify-between p-3 rounded-lg transition-all duration-300 ${
                  index === 0 ? 'bg-gradient-to-r from-yellow-50 to-yellow-100 shadow-sm' : 
                  index === 1 ? 'bg-gradient-to-r from-slate-50 to-slate-100' : 
                  index === 2 ? 'bg-gradient-to-r from-amber-50 to-amber-100' : 
                  'hover:bg-gray-50'
                }`}
                style={index === 0 ? {animation: 'glow 2s infinite'} : {}}
                onMouseEnter={() => index === 0 && setShowConfetti(true)}
                onMouseLeave={() => setShowConfetti(false)}
              >
                <div className="flex items-center gap-4">
                  {renderIcon(index)}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold ${index < 3 ? 'text-gray-800' : 'text-gray-600'}`}>
                        {entry.name}
                      </span>
                      {index < 3 && (
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          index === 0 ? 'bg-yellow-100 text-yellow-700' : 
                          index === 1 ? 'bg-gray-100 text-gray-700' : 
                          'bg-amber-100 text-amber-700'
                        }`}>
                          {index === 0 ? 'Champion' : index === 1 ? 'Runner-up' : 'Bronze'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-xs mt-1">
                      <span className={`flex items-center gap-0.5 ${colorClass}`}>
                        {achievement.icon}
                        <span>{achievement.text}</span>
                      </span>
                      {achievement.days && (
                        <span className="text-gray-500">
                          · {achievement.days} day{achievement.days !== 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end">
                  <div className="flex items-center gap-1">
                    <span className={`font-mono font-bold text-lg ${
                      index === 0 ? 'text-yellow-600' : 
                      index === 1 ? 'text-gray-600' : 
                      index === 2 ? 'text-amber-700' : 
                      'text-gray-500'
                    }`}>
                      {entry.points.toLocaleString()}
                    </span>
                    <span className={`text-xs ${
                      index === 0 ? 'text-yellow-600' : 
                      index === 1 ? 'text-gray-600' : 
                      index === 2 ? 'text-amber-700' : 
                      'text-gray-500'
                    }`}>pts</span>
                  </div>
                  
                  {index < 3 && (
                    <div className="flex mt-1">
                      {[...Array(3 - index)].map((_, i) => (
                        <Star 
                          key={i} 
                          size={12} 
                          className={`${
                            index === 0 ? 'text-yellow-400' : 
                            index === 1 ? 'text-gray-400' : 
                            'text-amber-400'
                          } ${i % 2 === 0 ? 'animate-pulse' : ''}`} 
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          
          {displayData.length === 0 && !loading && (
            <div className="text-center py-8 text-gray-500">
              No leaderboard data available
            </div>
          )}
        </div>
        
        <div className="mt-6 text-center">
          <button className="bg-gradient-to-r from-purple-600 to-blue-500 text-white px-4 py-2 rounded-full font-medium flex items-center gap-2 mx-auto hover:from-purple-700 hover:to-blue-600 transition-all">
            <Gift size={16} />
            <span>Join the challenge</span>
          </button>
        </div>
      </div>
    </div>
  );
}