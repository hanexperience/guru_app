"use client";

import { useState, useEffect } from 'react';
import { Rocket, Send, Loader2, Gift, MapPin } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import type { User } from '@supabase/supabase-js';

// --- Combined Local Rewards Hero & Expansion Module ---
const CombinedRewardsModule = () => {
    const [inputValue, setInputValue] = useState('');
    const [loading, setLoading] = useState(false);
    const [feedback, setFeedback] = useState({ message: '', type: '' });
    const [currentUser, setCurrentUser] = useState<User | null>(null);

    // New state for user points and stats
    const [userPoints, setUserPoints] = useState<number | '…' | '!'>('…');
    const [errorPoints, setErrorPoints] = useState<string | null>(null);
    const [userStats, setUserStats] = useState({ totalRedeemed: '…', rank: '…' });

    useEffect(() => {
        const checkUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            setCurrentUser(user);
        };
        checkUser();
    }, []);

    // New useEffect to fetch points
    useEffect(() => {
        const fetchPoints = async () => {
            setUserPoints('…');
            setErrorPoints(null);

            if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
                console.error("Supabase URL environment variable is not set.");
                setErrorPoints("App configuration error.");
                setUserPoints('!');
                return;
            }

            try {
                const { data: { session }, error: sessionError } = await supabase.auth.getSession();
                if (sessionError || !session) {
                    throw new Error("User session not found. Cannot fetch points.");
                }

                // Correctly invoking the Edge Function for points
                const { data, error } = await supabase.functions.invoke('points/get', {
                    headers: {
                        'Authorization': `Bearer ${session.access_token}`,
                    }
                });

                if (error) {
                    const errorData = await data.json().catch(() => null);
                    throw new Error(errorData?.error || error.message);
                }

                setUserPoints(data.points as number);
                // Assuming the function also returns redeemed and rank
                if (data.total_redeemed !== undefined) {
                    setUserStats(prev => ({ ...prev, totalRedeemed: data.total_redeemed }));
                }

            } catch (err: any) {
                console.error('Error fetching points:', err);
                setErrorPoints(err.message);
                setUserPoints('!');
            }
        };

        if (currentUser) {
            fetchPoints();
        }
    }, [currentUser]);
    
    // New useEffect to fetch the leaderboard and find the user's rank
    useEffect(() => {
        const fetchLeaderboard = async () => {
            try {
                const { data: { session }, error: sessionError } = await supabase.auth.getSession();
                if (sessionError || !session) {
                    throw new Error("User session not found. Cannot fetch leaderboard.");
                }

                const { data, error } = await supabase.functions.invoke('leaderboard', {
                    body: { limit: 10 },
                    headers: {
                        'Authorization': `Bearer ${session.access_token}`,
                    }
                });

                if (error) {
                    throw new Error(error.message);
                }

                const { leaderboard } = data;
                
                const userEntry = leaderboard.find((entry: any) => entry.user_id === currentUser?.id);
                if (userEntry) {
                    setUserStats(prev => ({ ...prev, rank: userEntry.rank }));
                } else {
                    setUserStats(prev => ({ ...prev, rank: 'N/A' }));
                }
            } catch (err: any) {
                console.error('Error fetching leaderboard:', err);
                setUserStats(prev => ({ ...prev, rank: '!' }));
            }
        };
        
        if (currentUser) {
            fetchLeaderboard();
        }
    }, [currentUser]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setFeedback({ message: '', type: '' });
    
        const { data: { session } } = await supabase.auth.getSession();
    
        if (!session) {
          setFeedback({ message: 'You must be logged in to make a request.', type: 'error' });
          setLoading(false);
          return;
        }
    
        if (!inputValue.trim()) {
          setFeedback({ message: 'Please enter a suburb.', type: 'error' });
          setLoading(false);
          return;
        }
    
        try {
          const response = await fetch(
            `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/request-suburb`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${session.access_token}`,
              },
              body: JSON.stringify({ suburb_name: inputValue }),
            }
          );
    
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: "An unknown error occurred." }));
            throw new Error(errorData.error);
          }
    
          setFeedback({ message: 'Thanks for your suggestion!', type: 'success' });
          setInputValue('');
    
        } catch (error: any) {
          setFeedback({ message: error.message || 'Something went wrong. Please try again.', type: 'error' });
          console.error("Function call error:", error);
        } finally {
          setLoading(false);
        }
    };
    
    return (
        <div className="relative overflow-hidden bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 rounded-2xl p-6 md:p-8 text-white shadow-xl">
            {/* Main Content (Tighter Layout) */}
            <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="space-y-3 flex-grow">
                    <div className="flex items-center gap-2">
                        <Gift className="w-6 h-6" />
                        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Local Rewards Hub</h1>
                        <div className="bg-white/20 text-white text-xs font-bold px-2 py-0.5 rounded-full">BETA</div>
                    </div>
                    <p className="text-base md:text-lg text-emerald-50 max-w-xl">
                        Discover exclusive experiences and save. Your points are valuable and ready to use as we grow!
                    </p>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 pt-1">
                        <div className="flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-emerald-200" />
                            <span className="text-emerald-100 text-sm">Now serving Carrum, Bonbeach, Aspendale & Edithvale</span>
                        </div>
                    </div>
                </div>
                <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4 w-full md:w-auto md:min-w-[180px]">
                    <div className="text-center">
                        <div className="text-3xl font-bold mb-1">{userPoints}</div>
                        <div className="text-emerald-100 text-sm mb-3">Available Points</div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="bg-white bg-opacity-20 rounded-lg p-2">
                                <div className="font-semibold text-sm">{userStats.totalRedeemed}</div>
                                <div className="text-emerald-200 text-xs">Redeemed</div>
                            </div>
                            <div className="bg-white bg-opacity-20 rounded-lg p-2">
                                <div className="font-semibold text-sm">#{userStats.rank}</div>
                                <div className="text-emerald-200 text-xs">Rank</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            {/* "We're Growing" section with reduced padding */}
            <div className="relative z-10 mt-6 p-4 bg-white/10 backdrop-blur-sm rounded-xl">
                <h3 className="font-bold text-white mb-2 flex items-center gap-2 text-lg">
                    <Rocket className="w-5 h-5 text-purple-200" />
                    We're Growing!
                </h3>
                <p className="text-sm text-white/80 mb-3">
                    Let us know where to go next!
                </p>
                <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
                    <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder="Enter your suburb or postcode"
                        className="flex-grow p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-400 focus:border-transparent transition text-slate-900"
                        disabled={loading}
                    />
                    <button
                        type="submit"
                        className="bg-purple-600 text-white font-semibold px-4 py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-purple-700 transition-colors disabled:bg-purple-400"
                        disabled={loading}
                    >
                        {loading ? (
                            <Loader2 size={16} className="animate-spin" />
                        ) : (
                            <Send size={16} />
                        )}
                        <span>{loading ? 'Submitting...' : 'Request'}</span>
                    </button>
                </form>
                {feedback.message && (
                    <p className={`mt-2 text-xs font-medium ${feedback.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                        {feedback.message}
                    </p>
                )}
            </div>

            <div className="absolute -top-4 -right-4 w-16 h-16 bg-white bg-opacity-10 rounded-full"></div>
            <div className="absolute -bottom-6 -left-6 w-20 h-20 bg-white bg-opacity-5 rounded-full"></div>
        </div>
    );
};


// --- Combined Main Module ---
export default function RewardsAndExpansionModule() {
    return <CombinedRewardsModule />;
}
