// /lib/points.ts
import { SupabaseClient } from '@supabase/supabase-js';

/**
 * A reusable and safe function to award points to the currently logged-in user.
 * It handles getting the user's session and making the authenticated API call.
 * @param supabase - The Supabase client instance.
 * @param points - The number of points to award.
 * @param reason - A unique string describing why the points are being awarded.
 * @returns The new total points for the user, or undefined on failure.
 */
export async function awardPoints(supabase: SupabaseClient, points: number, reason: string) {
  try {
    // Get the current user's session to access the auth token
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      console.error("Cannot award points: User is not logged in.");
      return; // Exit if there's no active session
    }

    // Call the 'add-points' Edge Function with the required Authorization header
    const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/add-points`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ points, reason }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error(`[Error] API call to add points failed with status ${response.status}:`, errorData);
      return;
    }

    const data = await response.json();
    return data.points; // Return the new total points

  } catch (error) {
    console.error("[Error] A network error occurred while trying to award points:", error);
  }
}
