// Import necessary libraries from Deno and Supabase
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.0.0";

// --- CORS HEADERS ---
// These are the permission headers your function needs to send.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', // Allow GET, POST, and the preflight OPTIONS request
};

interface LeaderboardUser {
  user_id: string;
  name: string;
  points: number;
}

serve(async (req) => {
  // --- PREFLIGHT REQUEST HANDLING ---
  // The browser sends a "preflight" OPTIONS request first to check if the actual request is safe to send.
  // We handle that here by immediately returning a success response with the CORS headers.
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: req.headers.get("Authorization")! } } }
    );

    const url = new URL(req.url);
    // Correctly get the limit from URL query parameters for a GET request
    const limitParam = url.searchParams.get("limit") || "10";
    const limit = parseInt(limitParam, 10);

    if (isNaN(limit)) {
      return new Response(
        JSON.stringify({ error: "Invalid 'limit' parameter" }),
        // We now include the CORS headers in every response
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data, error } = await supabase
      .from("users")
      .select("user_id, user_nickname, points")
      .order("points", { ascending: false })
      .limit(limit); // Use the limit from the URL parameter

    if (error) {
      console.error("Error fetching leaderboard:", error);
      throw error;
    }

    const leaderboard: LeaderboardUser[] = data.map((user) => ({
      user_id: user.user_id,
      name: user.user_nickname || user.user_id,
      points: user.points,
    }));

    return new Response(
      JSON.stringify({ leaderboard }),
      // We now include the CORS headers in every response
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("Internal server error:", e.message);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      // We now include the CORS headers in every response
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});