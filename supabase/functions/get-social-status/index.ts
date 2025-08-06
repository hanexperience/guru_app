// /supabase/functions/get-social-status/index.ts

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0'
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // FIX: Explicitly handle only GET requests to prevent errors from other methods.
  // The "Unexpected end of JSON input" error happens when a POST request with an empty body is received.
  if (req.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 405,
    });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    )

    // Authenticate the user from the request header
    const authHeader = req.headers.get('Authorization')!
    const { data: { user } } = await supabaseAdmin.auth.getUser(authHeader.replace('Bearer ', ''))
    if (!user) throw new Error("User not found")

    // Initialize all possible social actions with a status of false
    const statusMap = {
      followTwitter: false,
      shareGeneric: false,
      followInstagram: false,
      shareFacebook: false,
    };

    // Query the database for all actions this user has completed
    const { data: completedActions, error } = await supabaseAdmin
      .from('social_rewards')
      .select('action')
      .eq('user_id', user.id);

    if (error) throw error;

    // Update the map to true for each completed action
    for (const record of completedActions) {
      if (record.action in statusMap) {
        statusMap[record.action] = true;
      }
    }

    return new Response(JSON.stringify(statusMap), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
