import { supabase } from './supabaseClient';
import toast from 'react-hot-toast';

export const toggleFollowUser = async (
  followingId: string,
  followerId: string,
  wasFollowing: boolean
): Promise<boolean> => {
  try {
    if (wasFollowing) {
      // --- UNFOLLOW LOGIC (This part is fine) ---
      const { error } = await supabase
        .from('user_follows')
        .delete()
        .eq('follower_id', followerId)
        .eq('following_id', followingId);

      if (error) throw error;
      toast.success('Unfollowed user.');

    } else {
      // --- MODIFIED FOLLOW LOGIC (The Fix) ---
      // We use 'upsert' with 'ignoreDuplicates: true'.
      // This tells Supabase to attempt an insert, but if a row with the
      // same primary key already exists, do nothing and do not return an error.
      const { error } = await supabase
        .from('user_follows')
        .upsert(
          {
            follower_id: followerId,
            following_id: followingId,
          },
          {
            onConflict: 'follower_id, following_id', // Specify the primary key columns
            ignoreDuplicates: true, // This is the key change
          }
        );

      if (error) throw error;
      toast.success('Followed user!');
    }

    return true; // Return true on success

  } catch (error: any) {
    console.error('Error toggling follow state:', error);
    toast.error(error.message || 'Could not update follow status.');
    return false; // Return false on failure
  }
};