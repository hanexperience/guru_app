import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // 1. Authenticate the user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Unauthorized');
    const token = authHeader.replace('Bearer ', '');

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );

    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !user) throw new Error('Unauthorized');

    // 2. Get the preferences from the request body
    const { meal_preferences, cooking_time, food_allergies } = await req.json();

    // 3. Update the user's profile in the database
    const { data, error } = await supabaseAdmin
      .from('users')
      .update({
        meal_preferences: meal_preferences,
        cooking_time: cooking_time,
        food_allergies: food_allergies,
        // Also set a flag to indicate this onboarding step is complete
        onboarding_intro_complete: true 
      })
      .eq('user_id', user.id)
      .select()
      .single();

    if (error) throw error;

    // 4. Return the updated user profile
    return new Response(JSON.stringify({ user: data }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error(`[ERROR] /update-user-preferences failed: ${err.message}`);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
