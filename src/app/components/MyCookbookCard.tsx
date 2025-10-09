import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Utensils, BookText } from 'lucide-react';
import Image from 'next/image';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import CustomLoader from '../components/CustomLoader';

export interface CookbookMeal {
    id: number;
    name: string;
    image: string;
    created_at: string;
    user_nickname: string;
}

export interface MyCookbookCardProps {
    theme: 'light' | 'dark';
    userId: string;
}

export default function MyCookbookCard({ theme, userId }: MyCookbookCardProps) {
    const [meal, setMeal] = useState<CookbookMeal | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

useEffect(() => {
    const fetchMeal = async () => {
        setLoading(true);
        setError(null);

        if (!userId) {
            setLoading(false);
            setError("Please log in to view recipes.");
            return;
        }

        try {
            // Fetch the meal ID from the dashboard_config table
            const { data: configData, error: configError } = await supabase
                .from('dashboard_config')
                .select('displayed_meal_id')
                .limit(1)
                .single();

            if (configError) throw configError;

            const mealId = configData?.displayed_meal_id;

            if (!mealId) {
                setLoading(false);
                return; // No meal ID configured, display empty state
            }
            
            // Corrected query as before
            const { data, error: mealError } = await supabase
                .from('meals')
                .select(`
                    id, 
                    name, 
                    image, 
                    created_at, 
                    user_id,
                    users (user_nickname)
                `)
                .eq('id', mealId)
                .single();

            // *** ADD THESE LOGS FOR DEBUGGING ***
            console.log("Supabase query result data:", data);
            console.log("Supabase query result error:", mealError);
            // ***********************************
            
            if (mealError) throw mealError;

            if (data) {
                const user_nickname = (data.users as { user_nickname: string | null } | null)?.user_nickname;
                setMeal({
                    ...data,
                    user_nickname: user_nickname || 'A fellow cook',
                });
            } else {
                setMeal(null);
            }
        } catch (err: any) {
            console.error("Error fetching meal:", err);
            setError("Failed to load a recipe. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    fetchMeal();
}, [userId]);


    const handleCardClick = () => {
        router.push('/cookbook');
    };

    if (loading) {
        return (
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-6 rounded-xl shadow-lg flex flex-col items-center justify-center ${theme === 'dark' ? 'bg-gray-800 text-gray-400' : 'bg-white text-gray-500'}`}
                style={{ minHeight: '300px' }}
            >
                <CustomLoader className="mr-3" size={48} speed="fast" />
                <span className="mt-4 text-sm">Finding your next meal...</span>
            </motion.div>
        );
    }

    if (error) {
        return (
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-6 rounded-xl shadow-lg text-center flex flex-col items-center justify-center ${theme === 'dark' ? 'bg-gray-800 text-red-400' : 'bg-red-50 text-red-600'}`}
                style={{ minHeight: '300px' }}
            >
                <BookText size={24} />
                <span className="mt-4">{error}</span>
            </motion.div>
        );
    }
    
    if (!meal) {
        return (
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-6 rounded-xl shadow-lg text-center flex flex-col items-center justify-center ${theme === 'dark' ? 'bg-gray-800/80 backdrop-blur-md text-white' : 'bg-white/80 backdrop-blur-md text-gray-800'}`}
                style={{ minHeight: '300px' }}
            >
                <BookText size={24} />
                <h3 className="text-xl font-bold mt-4">Cookbook Empty</h3>
                <p className="mt-2 text-sm opacity-80">
                    You haven't added any meals to your cookbook yet.
                </p>
                <motion.button 
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleCardClick}
                    className="mt-4 px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-500 text-white shadow-md hover:bg-emerald-600 transition-colors"
                >
                    Add Your First Meal!
                </motion.button>
            </motion.div>
        );
    }

    return (
        <motion.div
            key={meal.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            whileHover={{ y: -5, scale: 1.02 }}
            transition={{ type: "spring", stiffness: 150, damping: 20 }}
            className={`cursor-pointer rounded-2xl shadow-xl overflow-hidden relative flex flex-col ${theme === 'dark' ? 'bg-gray-800/80 text-white border border-gray-700' : 'bg-white/80 text-gray-900 border border-gray-200'}`}
            onClick={handleCardClick}
        >
            <div className="relative w-full h-56 overflow-hidden">
            {meal.image && (
                <>
                {/* Repeated image left */}
                <div
                    className="absolute inset-y-0 left-0 w-1/4"
                    style={{
                    backgroundImage: `url(${meal.image})`,
                    backgroundRepeat: 'repeat-x',
                    backgroundPosition: 'left center',
                    backgroundSize: 'contain',
                    filter: 'blur(2px) brightness(0.8)',
                    zIndex: 1,
                    }}
                />
                {/* Main image centered, fit without stretching */}
                <div className="absolute inset-0 flex items-center justify-center z-10">
                    <Image
                    src={meal.image}
                    alt={meal.name}
                    width={320}
                    height={224}
                    style={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        objectFit: 'contain',
                        objectPosition: 'center',
                        background: 'transparent',
                    }}
                    className="relative"
                    priority
                    />
                </div>
                {/* Repeated image right */}
                <div
                    className="absolute inset-y-0 right-0 w-1/4"
                    style={{
                    backgroundImage: `url(${meal.image})`,
                    backgroundRepeat: 'repeat-x',
                    backgroundPosition: 'right center',
                    backgroundSize: 'contain',
                    filter: 'blur(2px) brightness(0.8)',
                    zIndex: 1,
                    }}
                />
                <div className="absolute inset-x-0 bottom-0 top-1/2 bg-gradient-to-t from-black/80 to-transparent z-20" />
                <div className="absolute bottom-4 left-4 right-4 text-white z-30">
                    <p className="text-sm font-bold opacity-80">Today's Feature Meal</p>
                    <h3 className="text-xl font-bold truncate pr-2 mt-1">{meal.name}</h3>
                </div>
                </>
            )}
            </div>
            <div className="p-4 flex-1">
            <p className={`mt-1 text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                by <span className="font-semibold">{meal.user_nickname}</span>
            </p>
            </div>
            <div className="absolute inset-0 bg-transparent rounded-2xl ring-2 ring-transparent group-hover:ring-emerald-500 transition-all duration-300 pointer-events-none" />
        </motion.div>
    );
}