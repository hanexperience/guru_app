"use client";

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import useSupabaseSession from '@/lib/useSupabaseSession';
import { CommunityCookbookCard, FeaturedCreatorCard } from '../components/CookbookCards';
import CustomLoader from '@/app/components/CustomLoader';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';

export default function CommunityPage() {
    const { userId } = useSupabaseSession('/auth/login');
    const router = useRouter();
    const [cookbooks, setCookbooks] = useState([]);
    const [creators, setCreators] = useState([]);
    const [savedCookbookIds, setSavedCookbookIds] = useState(new Set<string>());
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                // 1. Fetch Cookbooks & Saved status
                const [cookbooksRes, savedRes, creatorsData] = await Promise.all([
                    supabase.rpc('get_community_cookbooks'),
                    userId ? supabase.from('saved_cookbooks').select('cookbook_id').eq('user_id', userId) : { data: [] },
                    fetchFeaturedCreators()
                ]);

                setCookbooks(cookbooksRes.data || []);
                
                const ids = new Set((savedRes.data || []).map((item: any) => item.cookbook_id));
                setSavedCookbookIds(ids as Set<string>);
                setCreators(creatorsData as any);

            } catch (error) {
                console.error("Error fetching community", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [userId]);

    const fetchFeaturedCreators = async () => {
        const { data: creatorsRaw } = await supabase.from('creators').select('user_id, bio').eq('is_featured', true).limit(10);
        if (!creatorsRaw || creatorsRaw.length === 0) return [];
        
        const userIds = creatorsRaw.map(c => c.user_id);
        const { data: users } = await supabase.from('users').select('user_id, user_nickname, avatar_url, is_verified').in('user_id', userIds);
        
        const userMap = new Map(users?.map(u => [u.user_id, u]));
        return creatorsRaw.map(c => ({ ...c, ...userMap.get(c.user_id), id: c.user_id }));
    };

    const handleSaveToggle = async (cookbook: any) => {
        if (!userId) return toast.error("Please log in.");
        if (savedCookbookIds.has(cookbook.id)) {
            await supabase.from('saved_cookbooks').delete().eq('user_id', userId).eq('cookbook_id', cookbook.id);
            const newSet = new Set(savedCookbookIds); newSet.delete(cookbook.id); setSavedCookbookIds(newSet);
            toast.success("Removed from saved.");
        } else {
            await supabase.from('saved_cookbooks').insert({ user_id: userId, cookbook_id: cookbook.id });
            setSavedCookbookIds(prev => new Set(prev).add(cookbook.id));
            toast.success("Saved!");
        }
    };

    if (isLoading) return <div className="flex justify-center py-10"><CustomLoader size={48} /></div>;

    return (
        <div className="space-y-12">


            {creators.length > 0 && (
                <div>
                    <h3 className="text-2xl font-bold mb-6 text-gray-800 dark:text-white">✨ Spotlight</h3>
                    <div className="flex gap-6 overflow-x-auto pb-4 -mb-4">
                        {creators.map((creator: any) => (
                            <FeaturedCreatorCard 
                                key={creator.id} 
                                creator={creator} 
                                onAuthorClick={(c: any) => router.push(`/user?id=${c.id}`)}
                            />
                        ))}
                    </div>
                </div>
            )}

            <div>
                <h3 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">Community Cookbooks</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {cookbooks.map((cookbook: any) => (
                        <CommunityCookbookCard 
                            key={cookbook.id} 
                            cookbook={cookbook} 
                            isSaved={savedCookbookIds.has(cookbook.id)}
                            onSave={handleSaveToggle}
                            onUnsave={handleSaveToggle}
                            onSelect={(cb: any) => router.push(`/cookbook/view?id=${cb.id}`)} 
                            onAuthorClick={(author: any) => router.push(`/user?id=${author.id}`)}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}