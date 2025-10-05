"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import useSupabaseSession from '@/lib/useSupabaseSession';
import { BookOpen, Plus } from 'lucide-react';
import AddToPlanModal from './AddToPlanModal'; // Import the new modal
import toast from 'react-hot-toast'; // Import toast for notifications

const RecipeCard = ({ post, onAddToPlanClick }) => (
  <div className="border rounded-lg overflow-hidden shadow-sm bg-white">
    <img src={post.image_url || '/placeholder.png'} alt={post.title} className="w-full h-40 object-cover" />
    <div className="p-4">
      <div className="flex items-center gap-2 mb-2">
          <img src={post.blogs.logo_url} alt={post.blogs.name} className="w-6 h-6 rounded-full border" />
          <span className="text-xs font-medium text-gray-600">{post.blogs.name}</span>
      </div>
      <h3 className="font-bold text-gray-800 line-clamp-2">{post.title}</h3>
      <div className="mt-4 flex gap-2">
        <a href={post.post_url} target="_blank" rel="noopener noreferrer" className="flex-1 text-center px-3 py-2 text-sm rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium flex items-center justify-center gap-1.5">
          <BookOpen size={14} /> View
        </a>
        {/* ✅ FIX: Call the handler function when the button is clicked */}
        <button onClick={() => onAddToPlanClick(post)} className="flex-1 text-center px-3 py-2 text-sm rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-medium flex items-center justify-center gap-1.5">
          <Plus size={14} /> Add to Plan
        </button>
      </div>
    </div>
  </div>
);

export default function DiscoverPage() {
  const { session, userId } = useSupabaseSession();
  const [blogs, setBlogs] = useState([]);
  const [followedBlogIds, setFollowedBlogIds] = useState<Set<number>>(new Set());
  const [feed, setFeed] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);

  useEffect(() => {
    async function fetchData() {
      if (!session) return;
      setIsLoading(true);
      const headers = { 'Authorization': `Bearer ${session.access_token}` };

      const [blogsRes, followedRes, feedRes] = await Promise.all([
        fetch('/api/blogs'),
        fetch('/api/blogs/followed', { headers }),
        fetch('/api/feed', { headers })
      ]);

      if (blogsRes.ok) setBlogs(await blogsRes.json());
      if (followedRes.ok) setFollowedBlogIds(new Set(await followedRes.json()));
      if (feedRes.ok) setFeed(await feedRes.json());
      
      setIsLoading(false);
    }
    fetchData();
  }, [session]);

  const handleFollow = async (blogId: number, isFollowing: boolean) => {
    if (!userId || !session?.access_token) return;

    setFollowedBlogIds(prev => {
      const newSet = new Set(prev);
      isFollowing ? newSet.delete(blogId) : newSet.add(blogId);
      return newSet;
    });

    const res = await fetch('/api/blogs/follow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
        body: JSON.stringify({ userId, blogId, isFollowing })
    });

    if (res.ok) {
      const feedRes = await fetch('/api/feed', { headers: { 'Authorization': `Bearer ${session.access_token}` } });
      if (feedRes.ok) setFeed(await feedRes.json());
    } else {
        setFollowedBlogIds(prev => {
            const newSet = new Set(prev);
            isFollowing ? newSet.add(blogId) : newSet.delete(blogId);
            return newSet;
        });
        alert("Failed to update follow status.");
    }
  };

  if (isLoading) {
    return <p className="p-4">Loading Discover...</p>;
  }

    const handleAddToPlanClick = (post) => {
    setSelectedPost(post);
    setIsModalOpen(true);
  };

  // ✅ FIX: Function to handle the confirmation from the modal
  const handleConfirmAddToPlan = async ({ dayIndex, mealType }) => {
    if (!selectedPost || !userId) return;

    // --- Start of new date calculation logic ---
    const today = new Date();
    // Normalize so Monday is 0, Sunday is 6
    const currentDayOfWeek = (today.getDay() + 6) % 7; 
    let dayDifference = dayIndex - currentDayOfWeek;
    
    // Ensure we always pick a date in the current week or the next
    if (dayDifference < 0) {
        dayDifference += 7; 
    }

    const targetDate = new Date();
    targetDate.setDate(today.getDate() + dayDifference);
    
    // Format the date as "YYYY-MM-DD" for the database
    const dateString = targetDate.toISOString().split('T')[0];
    // --- End of new date calculation logic ---

    const res = await fetch('/api/meal-plan/add-from-blog', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`
      },
      body: JSON.stringify({
        postId: selectedPost.id,
        date: dateString, // Send the calculated date string
        mealType
      })
    });

    if (res.ok) {
      toast.success(`"${selectedPost.title}" added to your meal plan!`);
      setIsModalOpen(false);
      setSelectedPost(null);
      router.push('/nutrition_dashboard');
    } else {
      toast.error("Failed to add recipe to your plan.");
    }
  };

  if (isLoading) {
    return <p className="p-4">Loading Discover...</p>;
  }

  return (
    <>
    <div>
      <h1 className="text-3xl font-bold p-4">Discover Blogs</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4">
        {blogs.map(blog => {
            // ✅ THE FIX IS HERE
            const isFollowing = followedBlogIds?.has(blog.id);
            return (
              <div key={blog.id} className="border rounded-lg p-4 flex justify-between items-center bg-white">
                <div>
                  <h2 className="font-bold">{blog.name}</h2>
                </div>
                <button
                  onClick={() => handleFollow(blog.id, isFollowing)}
                  className={`px-4 py-2 rounded-lg text-white font-medium transition-colors ${isFollowing ? 'bg-gray-500 hover:bg-gray-600' : 'bg-blue-500 hover:bg-blue-600'}`}
                >
                  {isFollowing ? 'Unfollow' : 'Follow'}
                </button>
              </div>
            );
        })}
      </div>
      
        <div className="p-4">
          <h2 className="text-2xl font-bold mb-4 border-t pt-4">Your Feed</h2>
          {feed.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {feed.map(post => (
                <RecipeCard key={post.id} post={post} onAddToPlanClick={handleAddToPlanClick} />
              ))}
            </div>
          ) : (
            <p className='text-gray-500'>Your feed is empty. Follow some blogs to see their latest recipes!</p>
          )}
        </div>
      </div>
      
      {/* ✅ FIX: Render the modal */}
      <AddToPlanModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        post={selectedPost}
        onConfirm={handleConfirmAddToPlan}
      />
    </>
  );
}