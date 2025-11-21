// app/cookbook/community.tsx
"use client";

import React, { useEffect, Suspense } from 'react';
import { CommunityCookbookCard, FeaturedCreatorCard } from '../components/CookbookCards';
import CustomLoader from '@/app/components/CustomLoader';
import { useRouter } from 'next/navigation';
import { useCookbookData } from '../CookbookContext'; 

function CommunityContent() {
    const router = useRouter();
    const { 
        communityCookbooks, featuredCreators, savedCookbookIds, 
        handleSaveCookbook, handleUnsaveCookbook, isCommunityLoading, // 🟢 USE DEDICATED LOADING STATE
        fetchCommunityData 
    } = useCookbookData();

    useEffect(() => {
        fetchCommunityData();
    }, [fetchCommunityData]);

    const handleSaveToggle = async (cookbook: any) => {
        if (savedCookbookIds.has(cookbook.id)) {
            await handleUnsaveCookbook(cookbook.id);
        } else {
            await handleSaveCookbook(cookbook);
        }
    };

    if (isCommunityLoading) return <div className="flex justify-center py-10"><CustomLoader size={48} /></div>; // 🟢 USE DEDICATED LOADING STATE

    return (
        <div className="space-y-12">
            {featuredCreators.length > 0 && (
                <div>
                    <h3 className="text-2xl font-bold mb-6 text-gray-800 dark:text-white">✨ Spotlight</h3>
                    <div className="flex gap-6 overflow-x-auto pb-4 -mb-4">
                        {featuredCreators.map((creator: any) => (
                            <FeaturedCreatorCard 
                                key={creator.id} 
                                creator={creator} 
                                // 🟢 FIX: Use user_id (the UUID) for navigation instead of the numeric creator 'id'
                                onAuthorClick={(c: any) => router.push(`/user?id=${c.user_id}`)} 
                            />
                        ))}
                    </div>
                </div>
            )}

            <div>
                <h3 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">Community Cookbooks</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {communityCookbooks.map((cookbook: any) => (
                        <CommunityCookbookCard 
                            key={cookbook.id} 
                            cookbook={cookbook} 
                            isSaved={savedCookbookIds.has(cookbook.id)}
                            onSave={handleSaveToggle}
                            onUnsave={handleSaveToggle}
                            onSelect={(cb: any) => router.push(`/cookbook/view?id=${cb.id}`)} 
                            onAuthorClick={(author: any) => router.push(`/user?id=${author.user_id}`)}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}

export default function CommunityPage() {
    return (
        <Suspense fallback={<div className="flex justify-center py-10"><CustomLoader size={48} /></div>}>
            <CommunityContent />
        </Suspense>
    );
}