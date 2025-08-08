import { serve } from "https://deno.land/std@0.178.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.43.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // --- THE FIX: We are now using the working pattern you provided ---

    // 1. Create a Supabase admin client using the Service Role Key
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SERVICE_ROLE_KEY")! // Use the powerful service key
    );

    // 2. Get the Authorization header from the incoming request
    const authHeader = req.headers.get('Authorization')!;
    if (!authHeader) {
      throw new Error("Missing Authorization header");
    }

    // 3. Get the user object by passing their token to the admin client
    const { data: { user } } = await supabaseAdmin.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (!user) {
      throw new Error("Authentication failed: User not found.");
    }

    // The rest of the logic remains the same
    const { suburb_name } = await req.json();
    if (!suburb_name || suburb_name.trim() === '') {
      throw new Error("Suburb name cannot be empty.");
    }

    // The admin client bypasses RLS, but it's still good to insert the user_id
    const { error } = await supabaseAdmin
      .from('suburb_requests')
      .insert({ suburb_name: suburb_name.trim(), user_id: user.id });

    if (error) throw error;

    return new Response(JSON.stringify({ message: "Request submitted successfully!" }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    console.error("Function Error:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400, // Use 400 for client-side errors like bad input or auth
    });
  }
});