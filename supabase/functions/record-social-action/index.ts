// /supabase/functions/record-social-action/index.ts

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0'
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// A map defining the points awarded for each action
const POINTS_MAP = {
    "followTwitter": 50,
    "shareGeneric": 50,
    "followInstagram": 50,
    "shareFacebook": 50,
    "shareTwitter": 50,
    "shareInstagram": 50, // Add this line
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { action_type } = await req.json();
    console.log(`Received action_type: ${action_type}`);

    if (!action_type || !(action_type in POINTS_MAP)) {
      console.error(`Invalid action_type received: ${action_type}`);
      throw new Error('Missing or invalid parameter: action_type');
    }

    const points_to_add = POINTS_MAP[action_type];
    console.log(`Action type ${action_type} maps to ${points_to_add} points.`);

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    )

    // Authenticate the user from the request header
    const authHeader = req.headers.get('Authorization')!
    const { data: { user } } = await supabaseAdmin.auth.getUser(authHeader.replace('Bearer ', ''))
    if (!user) throw new Error("User not found")
    console.log(`Authenticated user: ${user.id}`);

    // Call the database function to handle the transaction safely
    const { data, error } = await supabaseAdmin.rpc('record_social_and_award_points', {
      p_user_id: user.id,
      p_action_type: action_type,
      p_points_to_add: points_to_add,
    })

    if (error) throw error

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (err: any) {
    console.error(`Error in function: ${err.message}`);
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})