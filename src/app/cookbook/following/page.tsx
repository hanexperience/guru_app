// app/cookbook/following.tsx
"use client";

import React, { useState, useEffect, Suspense } from 'react'; // 1. Import Suspense
import { supabase } from '@/lib/supabaseClient';
import { FollowingUserCard, RequestCard, CookbookCard } from '../components/CookbookCards';
import CustomLoader from '@/app/components/CustomLoader';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { useCookbookData } from '../CookbookContext';


function FollowingContent() {
    const { 
        followingUsers, pendingRequests, followingMeals, 
        handleRelationshipAction, isFollowingLoading, userId, // 🟢 USE DEDICATED LOADING STATE
        fetchFollowingData 
    } = useCookbookData();

    useEffect(() => {
        fetchFollowingData();
    }, [fetchFollowingData]);

    const [activeSubView, setActiveSubView] = useState<'people' | 'recipes' | 'requests'>('people');
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        const timeout = setTimeout(async () => {
            if (searchTerm.trim().length > 1) {
                setIsSearching(true);
                const { data } = await supabase.rpc('search_users', { p_search_term: searchTerm });
                setSearchResults(data || []);
                setIsSearching(false);
            } else {
                setSearchResults([]);
            }
        }, 300);
        return () => clearTimeout(timeout);
    }, [searchTerm]);

    // 🟢 USE DEDICATED LOADING STATE
    if (isFollowingLoading && followingUsers.length === 0 && followingMeals.length === 0) { 
        return <div className="flex justify-center py-10"><CustomLoader size={48} /></div>;
    }

    return (
        <div className="space-y-8">
            <div className="relative mb-6">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="text" placeholder="Find users..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-12 pr-4 py-3 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-lg text-lg text-gray-900 dark:text-white"/>
            </div>

            {searchTerm.length > 1 ? (
                <div>
                    <h3 className="font-bold mb-4">Search Results</h3>
                    {isSearching ? <CustomLoader size={24} /> : (
                        <div className="space-y-4">
                            {searchResults.map((user: any) => (
                                <FollowingUserCard key={user.user_id} user={user} onAuthorClick={(u: any) => router.push(`/user?id=${u.user_id}`)} />
                            ))}
                        </div>
                    )}
                </div>
            ) : (
                <>
                    <div className="flex items-center gap-2 mb-6 border-b border-gray-200 dark:border-gray-700">
                        <button onClick={() => setActiveSubView('people')} className={`px-4 py-2 text-sm font-medium ${activeSubView === 'people' ? 'border-b-2 border-emerald-500 text-emerald-600' : 'text-gray-500 dark:text-gray-400'}`}>Foodies ({followingUsers.length})</button>
                        <button onClick={() => setActiveSubView('recipes')} className={`px-4 py-2 text-sm font-medium ${activeSubView === 'recipes' ? 'border-b-2 border-emerald-500 text-emerald-600' : 'text-gray-500 dark:text-gray-400'}`}>Recipes</button>
                        <button onClick={() => setActiveSubView('requests')} className={`px-4 py-2 text-sm font-medium relative ${activeSubView === 'requests' ? 'border-b-2 border-emerald-500 text-emerald-600' : 'text-gray-500 dark:text-gray-400'}`}>
                            Requests {pendingRequests.length > 0 && <span className="absolute top-1 right-0 block h-2 w-2 rounded-full bg-red-500 ring-2 ring-white"></span>}
                        </button>
                    </div>

                    {activeSubView === 'people' && (
                        <div className="space-y-4">{followingUsers.map((user: any) => (<FollowingUserCard key={user.id} user={user} onAuthorClick={(u: any) => router.push(`/user?id=${u.user_id}`)} />))}</div>
                    )}
                    
                    {activeSubView === 'requests' && (
                        <div className="space-y-4">{pendingRequests.map((req: any) => ( <RequestCard key={req.request_id} request={req} onAction={handleRelationshipAction} /> ))}</div>
                    )}

                    {activeSubView === 'recipes' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                            {followingMeals.map((meal: any) => ( 
                                <CookbookCard 
                                    key={meal.id} 
                                    meal={meal} 
                                    onSelectMeal={() => router.push(`/recipe?id=${meal.id}`)} 
                                    session={{ user: { id: userId } }} 
                                    // 🟢 FIX: Use 'user_id' for navigation. The 'id' on the author object is typically the UUID.
                                    // I've added a check for 'id' as a fallback, but 'user_id' is safer based on your context structure.
                                    onAuthorClick={(a: any) => router.push(`/user?id=${a.user_id || a.id}`)} 
                                /> 
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

// 4. Export the suspended component
export default function FollowingPage() {
    return (
        <Suspense fallback={<div className="flex justify-center py-10"><CustomLoader size={48} /></div>}>
            <FollowingContent />
        </Suspense>
    );
}