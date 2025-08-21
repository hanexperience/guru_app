import { supabase } from './supabaseClient'; // Make sure you have a file that exports your supabase client
import toast from 'react-hot-toast';

/**
 * Follows or unfollows a user based on the current follow state.
 * @param followingId - The ID of the user to be followed/unfollowed.
 * @param followerId - The ID of the current user performing the action.
 * @param wasFollowing - A boolean indicating if the user was being followed before the click.
 * @returns {Promise<boolean>} - True for success, false for failure.
 */
export const toggleFollowUser = async (
  followingId: string,
  followerId: string,
  wasFollowing: boolean
): Promise<boolean> => {
  try {
    if (wasFollowing) {
      // --- UNFOLLOW LOGIC ---
      // If they were already being followed, delete the relationship.
      const { error } = await supabase
        .from('user_follows')
        .delete()
        .eq('follower_id', followerId)
        .eq('following_id', followingId);

      if (error) throw error;
      toast.success('Unfollowed user.');

    } else {
      // --- FOLLOW LOGIC ---
      // If they were not being followed, create a new relationship.
      const { error } = await supabase
        .from('user_follows')
        .insert({
          follower_id: followerId,
          following_id: followingId,
        });
      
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