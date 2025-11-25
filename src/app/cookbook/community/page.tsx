"use client";

import React, { useEffect, useState, Suspense, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient'; 
import { 
    CommunityCookbookCard, 
    FeaturedCreatorCard, 
    CookbookCard,
} from '../components/CookbookCards';
import FilterBar from '../components/FilterBar'; 
import CustomLoader from '@/app/components/CustomLoader';
import { useCookbookData } from '../CookbookContext'; 
import { Search, X, ChevronLeft, ChevronRight } from 'lucide-react';

// --- STYLING CONSTANTS (Matches page.tsx) ---
// Note: We move the container classes INTO the CarouselRow component to manage the ref
const UNIFORM_CARD_CLASS = "flex-none w-[70%] sm:w-[45%] md:w-[30%] lg:w-[23%] xl:w-[19%] snap-start h-full";

// --- NEW: REUSABLE CAROUSEL COMPONENT ---
const CarouselRow = ({ children, className = "" }: { children: React.ReactNode, className?: string }) => {
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [showLeftArrow, setShowLeftArrow] = useState(false);
    const [showRightArrow, setShowRightArrow] = useState(true);

    const checkScroll = useCallback(() => {
        if (!scrollContainerRef.current) return;
        const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
        setShowLeftArrow(scrollLeft > 0);
        // Allow a small buffer (10px) for float math
        setShowRightArrow(Math.ceil(scrollLeft + clientWidth) < scrollWidth - 10);
    }, []);

    useEffect(() => {
        const container = scrollContainerRef.current;
        if (container) {
            container.addEventListener('scroll', checkScroll);
            checkScroll();
            window.addEventListener('resize', checkScroll);
        }
        return () => {
            if (container) container.removeEventListener('scroll', checkScroll);
            window.removeEventListener('resize', checkScroll);
        };
    }, [checkScroll, children]);

    const scroll = (direction: 'left' | 'right') => {
        if (!scrollContainerRef.current) return;
        const container = scrollContainerRef.current;
        const scrollAmount = container.clientWidth * 0.75; 
        
        container.scrollBy({
            left: direction === 'left' ? -scrollAmount : scrollAmount,
            behavior: 'smooth'
        });
    };

    return (
        <div className={`relative group/carousel ${className}`}>
            {/* LEFT ARROW */}
            {showLeftArrow && (
                <button 
                    onClick={() => scroll('left')}
                    className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-white/90 dark:bg-gray-800/90 shadow-lg backdrop-blur-sm p-3 rounded-full text-gray-700 dark:text-gray-200 hover:scale-110 transition-all border border-gray-100 dark:border-gray-700"
                >
                    <ChevronLeft size={24} />
                </button>
            )}

            {/* SCROLL CONTAINER (Now with scrollbar hiding classes) */}
            <div 
                ref={scrollContainerRef}
                className="flex overflow-x-auto gap-4 pb-4 snap-x snap-mandatory -mx-2 sm:-mx-4 px-4 sm:px-6 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
            >
                {children}
            </div>

            {/* RIGHT ARROW */}
            {showRightArrow && (
                <button 
                    onClick={() => scroll('right')}
                    className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-white/90 dark:bg-gray-800/90 shadow-lg backdrop-blur-sm p-3 rounded-full text-gray-700 dark:text-gray-200 hover:scale-110 transition-all border border-gray-100 dark:border-gray-700"
                >
                    <ChevronRight size={24} />
                </button>
            )}
        </div>
    );
};

function CommunityContent() {
    const router = useRouter();
    const { 
        communityCookbooks, featuredCreators, savedCookbookIds, 
        handleSaveCookbook, handleUnsaveCookbook, isCommunityLoading, 
        fetchCommunityData, session, mealRatings, handleRateMeal, 
        onAuthorClick 
    } = useCookbookData();

    const [curatedSections, setCuratedSections] = useState<any[]>([]);
    const [isCuratedLoading, setIsCuratedLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [activeCategory, setActiveCategory] = useState('All');
    const categories = ["Breakfast", "High Protein", "Vegan", "Dessert", "Under 30 Mins"];

    useEffect(() => { fetchCommunityData(); fetchCuratedSections(); }, [fetchCommunityData]);

    useEffect(() => {
        const performSearch = async () => {
            if (!searchTerm.trim()) { setSearchResults([]); return; }
            const { data } = await supabase.rpc('search_site_content', { p_search_term: searchTerm });
            setSearchResults(data || []);
        };
        const timeoutId = setTimeout(performSearch, 500);
        return () => clearTimeout(timeoutId);
    }, [searchTerm]);

    const handleCategoryClick = (category: string) => {
        setActiveCategory(category);
        setSearchTerm(category === 'All' ? '' : category);
    };

    const fetchCuratedSections = async () => {
        setIsCuratedLoading(true);
        const { data } = await supabase
            .from('curated_sections')
            .select(`id, title, items:curated_items(id, cookbook:cookbooks(*, author:users(user_id, user_nickname, avatar_url)), meal:meals(*, author:users(user_id, user_nickname, avatar_url)))`)
            .eq('is_active', true)
            .order('display_order');
        if (data) setCuratedSections(data as any);
        setIsCuratedLoading(false);
    };

    const handleSaveToggle = async (cookbook: any) => {
        if (savedCookbookIds.has(cookbook.id)) await handleUnsaveCookbook(cookbook.id);
        else await handleSaveCookbook(cookbook);
    };

    // Helper to render search items
    const renderSearchResult = (item: any) => {
         // (Simulated Search Result Logic - Replace with your actual implementation if needed)
         return null; 
    };

    if (isCommunityLoading || isCuratedLoading) return <div className="flex justify-center py-20"><CustomLoader size={48} /></div>;

    return (
        <div className="space-y-8 pb-20 min-h-screen">
            {/* 1. SEARCH INPUT */}
            <div className="relative mt-2">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input 
                    type="text" 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search recipes, creators, or tags..." 
                    className="w-full pl-12 pr-10 py-4 bg-white dark:bg-gray-800 border-none rounded-2xl shadow-sm focus:ring-2 focus:ring-emerald-500 text-lg text-gray-900 dark:text-white"
                />
                {searchTerm && (
                    <button onClick={() => { setSearchTerm(''); setActiveCategory('All'); }} className="absolute inset-y-0 right-4 flex items-center text-gray-400">
                        <X size={20} />
                    </button>
                )}
            </div>

            <FilterBar filters={categories} activeFilter={activeCategory} onFilterChange={handleCategoryClick} />

            {searchTerm ? (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                     {/* Search Results Grid */}
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                         {/* Map your search results here */}
                         {searchResults.map(item => renderSearchResult(item))}
                    </div>
                </div>
            ) : (
                <>
                    {/* 2. TRENDING CREATORS */}
                    {featuredCreators.length > 0 && (
                        <div>
                            <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-white pl-1">Trending Creators</h3>
                            <CarouselRow>
                                {featuredCreators.map((creator: any) => (
                                    <div key={creator.id} className="snap-start flex-shrink-0">
                                        <FeaturedCreatorCard creator={creator} onAuthorClick={(c: any) => router.push(`/user?id=${c.user_id}`)} />
                                    </div>
                                ))}
                            </CarouselRow>
                        </div>
                    )}

                    {/* 3. CURATED SECTIONS (Now using CarouselRow) */}
                    {curatedSections.map((section) => (
                        <div key={section.id}>
                            <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-white pl-1">{section.title}</h3>
                            <CarouselRow>
                                {section.items.map((item: any) => {
                                    if (item.cookbook) {
                                        return (
                                            <div key={`cb-${item.cookbook.id}`} className={UNIFORM_CARD_CLASS}>
                                                <CommunityCookbookCard 
                                                    cookbook={item.cookbook} 
                                                    hidePrice={true}
                                                    isSaved={savedCookbookIds.has(item.cookbook.id)}
                                                    onSave={handleSaveToggle}
                                                    onUnsave={handleSaveToggle}
                                                    onSelect={(cb: any) => router.push(`/cookbook/view?id=${cb.id}`)} 
                                                    onAuthorClick={(author: any) => router.push(`/user?id=${author.user_id}`)}
                                                />
                                            </div>
                                        );
                                    } else if (item.meal) {
                                        return (
                                            <div key={`meal-${item.meal.id}`} className={UNIFORM_CARD_CLASS}>
                                                <CookbookCard 
                                                    meal={item.meal} 
                                                    onSelectMeal={(m: any) => router.push(`/recipe?id=${m.id}`)} 
                                                    session={session} 
                                                    rating={mealRatings[item.meal.id] || null} 
                                                    onRateMeal={handleRateMeal} 
                                                    onAuthorClick={onAuthorClick} 
                                                />
                                            </div>
                                        );
                                    }
                                    return null;
                                })}
                            </CarouselRow>
                        </div>
                    ))}
                    
                    {/* 4. FALLBACK SECTION */}
                    <div>
                        <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-white pl-1">Fresh Off The Press</h3>
                        <CarouselRow>
                            {communityCookbooks.slice(0, 10).map((cookbook: any) => (
                                <div key={cookbook.id} className={UNIFORM_CARD_CLASS}>
                                    <CommunityCookbookCard 
                                        cookbook={cookbook} 
                                        isSaved={savedCookbookIds.has(cookbook.id)}
                                        onSave={handleSaveToggle}
                                        onUnsave={handleSaveToggle}
                                        onSelect={(cb: any) => router.push(`/cookbook/view?id=${cb.id}`)} 
                                        onAuthorClick={(author: any) => router.push(`/user?id=${author.user_id}`)}
                                    />
                                </div>
                            ))}
                        </CarouselRow>
                    </div>
                </>
            )}
        </div>
    );
}

export default function CommunityPage() {
    return (
        <Suspense fallback={<div className="flex justify-center py-20"><CustomLoader size={48} /></div>}>
            <CommunityContent />
        </Suspense>
    );
}