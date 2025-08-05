// /supabase/functions/add-points/index.ts

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0'
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = await req.json()
    
    // --- START DEBUG LOGGING ---
    // This will show us the exact request body in the function logs
    console.log('Received request body:', JSON.stringify(body, null, 2));
    // --- END DEBUG LOGGING ---

    const { points, reason } = body
    if (points === undefined || !reason) {
      // This is the line that is likely causing the 400 error
      throw new Error('Missing required parameters: points and reason')
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    )

    const authHeader = req.headers.get('Authorization')!
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token)

    if (userError) throw userError

    const { data, error } = await supabaseAdmin.rpc('award_points_for_reason', {
      p_user_id: user.id,
      p_points_to_add: points,
      p_reason: reason,
    })

    if (error) throw error

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (err: any) {
    // Log the specific error before returning the response
    console.error('Error in add-points function:', err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
