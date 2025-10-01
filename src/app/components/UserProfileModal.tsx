import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, Star, Send, Calendar, TrendingUp, ChefHat, Eye, Loader2, Clock, UserPlus, UserCheck, BookOpen } from 'lucide-react';

// Define the necessary types here so the component is self-contained.
interface Meal {
    id: string;
    name: string;
    image?: string;
    views?: number;
    calories: number;
    protein: number;
    ingredients: { name: string }[];
}

interface Author {
    id: string;
    nickname: string;
    avatar_url: string;
    bio?: string;
    totalMeals?: number;
    followers?: number;
    following?: number;
    joinedDate?: string;
    isVerified?: boolean;
}

export interface UserProfileModalProps {
    author: Author | null;
    isOpen: boolean;
    onClose: () => void;
    currentUserId?: string;
    relationshipStatus: 'not_friends' | 'pending_them' | 'pending_me' | 'friends' | null;
    onRelationshipAction: (action: 'request' | 'accept' | 'withdraw' | 'remove') => void;
    isFollowLoading: boolean;
    recentMeals?: Meal[];
    authorCookbooks?: any[];
    onGoToAuthorPage: () => void;
}

export interface UserProfileModalProps {
    author: Author | null;
    isOpen: boolean;
    onClose: () => void;
    currentUserId?: string;
    relationshipStatus: 'not_friends' | 'pending_them' | 'pending_me' | 'friends' | null;
    onRelationshipAction: (action: 'request' | 'accept' | 'withdraw' | 'remove') => void;
    isFollowLoading: boolean;
    recentMeals?: Meal[];
    authorCookbooks?: any[]; // Ensure this prop is here
    onGoToAuthorPage: () => void;
}

const UserProfileModal: React.FC<UserProfileModalProps> = ({
  author,
  isOpen,
  onClose,
  currentUserId,
  relationshipStatus,
  onRelationshipAction,
  isFollowLoading,
  recentMeals = [],
  authorCookbooks = [], // Add default empty array
  onGoToAuthorPage,
}) => {

  if (!isOpen) return null;

  // Loading state fix
  if (isFollowLoading || !author) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <motion.div className="bg-white rounded-3xl w-full max-w-2xl h-96 flex items-center justify-center">
            <Loader2 size={32} className="animate-spin text-gray-400" />
        </motion.div>
      </div>
    );
  }
    const renderActionButton = () => {

    if (isFollowLoading || !relationshipStatus) {
      return <Loader2 size={18} className="animate-spin" />;
    }

    switch (relationshipStatus) {
      case 'friends':
        return <><UserCheck size={18} /> Foodies</>;
      case 'pending_them':
        return <><Clock size={18} /> Request Sent</>;
      case 'pending_me':
        return <><UserPlus size={18} /> Accept Request</>;
      case 'not_friends':
      default:
        return <><Send size={18} /> Add Foodie</>;
    }
  };
  
const handleActionClick = () => {
    switch (relationshipStatus) {
        case 'pending_me':
            onRelationshipAction('accept');
            break;
        case 'not_friends':
            onRelationshipAction('request');
            break;
        case 'friends': // ADD THIS CASE
            if (confirm("Are you sure you want to remove this Foodie?")) {
                onRelationshipAction('remove');
            }
            break;
        default:
            break;
    }
};

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.8, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.8, opacity: 0, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden"
        >
         {/* Header */}
          <div className="relative bg-gradient-to-br from-purple-500 via-pink-500 to-red-500 p-6 text-white">
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
            >
              <X size={20} />
            </button>
            
            <div className="flex items-center gap-5">
              <div className="relative">
                <img
                  src={author.avatar_url || "https://placehold.co/80x80/cccccc/ffffff?text=U"}
                  alt={author.nickname}
                  className="w-20 h-20 rounded-full object-cover border-4 border-white/30"
                />
                {author.isVerified && (
                  <div className="absolute -bottom-1 -right-1 bg-blue-500 rounded-full p-1">
                    <CheckCircle size={16} className="text-white" />
                  </div>
                )}
              </div>
              
              <div className="flex-1">
                <h3 className="text-2xl font-bold flex items-center gap-2">
                  {author.nickname}
                  {author.isVerified && <Star size={18} className="text-yellow-300" />}
                </h3>
                <p className="text-white/80 text-sm mt-1">{author.bio || "Passionate home cook sharing delicious recipes"}</p>
                {author.joinedDate && (
                  <div className="flex items-center gap-1.5 mt-2 text-white/70 text-xs">
                    <Calendar size={12} />
                    <span>Joined {new Date(author.joinedDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="px-6 py-4 border-b border-gray-100">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-gray-800">{author.totalMeals || 0}</div>
                <div className="text-xs text-gray-500 uppercase tracking-wide">Recipes</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-800">
                  {author.followers ? (author.followers > 1000 ? `${(author.followers/1000).toFixed(1)}k` : author.followers) : 0}
                </div>
                <div className="text-xs text-gray-500 uppercase tracking-wide">Followers</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-800">{author.following || 0}</div>
                <div className="text-xs text-gray-500 uppercase tracking-wide">Following</div>
              </div>
            </div>
          </div>

          {/* --- FIX: Updated Recent Meals Preview section --- */}
          <div className="p-6">
            <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <TrendingUp size={16} />
            Popular Recipes
            </h4>
            {isFollowLoading ? ( // <-- ADD THIS CHECK
            <div className="text-center py-6">
                <Loader2 size={24} className="animate-spin text-gray-400 mx-auto" />
            </div>
            ) : recentMeals.length > 0 ? (
              <div className="grid grid-cols-2 gap-4">
                {recentMeals.slice(0, 4).map((meal) => (
                  <div key={meal.id} className="relative group cursor-pointer overflow-hidden rounded-xl">
                    <div className="aspect-video bg-gradient-to-br from-orange-400 to-pink-500">
                      {meal.image ? (
                        <img
                          src={meal.image}
                          alt={meal.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ChefHat size={24} className="text-white/80" />
                        </div>
                      )}
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-3">
                        <div className="text-white text-sm font-semibold truncate">{meal.name}</div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <Eye size={12} className="text-white/80" />
                          <span className="text-white/80 text-xs">{meal.views || 0}</span>
                        </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-gray-500 text-sm">No recipes shared yet.</div>
            )}
            </div>

       {/* Cookbooks Section */}
          <div className="px-6 pt-2 pb-6">
            <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <BookOpen size={16} />
                Cookbooks
            </h4>
            {authorCookbooks.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {authorCookbooks.map((cookbook) => (
                    <div key={cookbook.id} className="relative group cursor-pointer">
                        <div className="aspect-[3/4] rounded-lg overflow-hidden bg-gray-100">
                           <img src={cookbook.cover_image_url || 'https://placehold.co/300x400/cccccc/ffffff?text=C'} alt={cookbook.name} className="w-full h-full object-cover" />
                        </div>
                        <p className="text-xs font-semibold text-gray-700 mt-2 truncate">{cookbook.name}</p>
                    </div>
                    ))}
                </div>
            ) : (
                <div className="text-center py-4 text-gray-500 text-sm">No cookbooks published yet.</div>
            )}
          </div>


          {/* UPDATED Action Buttons */}
          {currentUserId !== author.id && (
              <div className="px-6 pb-6 pt-4 flex gap-3 border-t border-gray-100">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleActionClick}
                 disabled={isFollowLoading || relationshipStatus === 'pending_them'} // REMOVE 'friends' from disabled
                  className={`flex-1 py-3 px-6 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 
                    ${relationshipStatus === 'not_friends' ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600 shadow-lg' : ''}
                    ${relationshipStatus === 'pending_me' ? 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg' : ''}
                    ${relationshipStatus === 'pending_them' ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''}
                    ${relationshipStatus === 'friends' ? 'bg-green-100 text-green-700 cursor-not-allowed' : ''}
                  `}
                >
                  {renderActionButton()}
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={onGoToAuthorPage}
                  className="flex-1 py-3 px-6 rounded-xl font-semibold text-sm transition-all bg-gray-100 text-gray-700 hover:bg-gray-200 flex items-center justify-center gap-2"
                >
                  <BookOpen size={18} />
                  View Recipes
                </motion.button>
              </div>
            )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default UserProfileModal;