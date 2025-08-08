// supabase/functions/update-user-profile/index.ts

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';

// FIX: Add 'http://127.0.0.1:3000' to the list of allowed origins
const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000', // <-- Add this line
  // 'https://your-production-site.com' // Your production URL
];

const corsHeaders = (origin: string) => ({
  'Access-Control-Allow-Origin': allowedOrigins.includes(origin) ? origin : allowedOrigins[0],
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
});

serve(async (req) => {
  const origin = req.headers.get('Origin') || '';
  const headers = corsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers });
  }

  try {
    const authHeader = req.headers.get('Authorization')!;
    const supabaseAdmin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SERVICE_ROLE_KEY') ?? '');
    const { data: { user } } = await supabaseAdmin.auth.getUser(authHeader.replace('Bearer ', ''));
    if (!user) throw new Error("User not found");

    const profileData = await req.json();

    const { error } = await supabaseAdmin
      .from('users')
      .update({
        user_nickname: profileData.user_nickname,
        location: profileData.location,
        specials_importance: profileData.specials_importance,
        usual_shops: profileData.usual_shops,
        food_waste_frequency: profileData.food_waste_frequency,
      })
      .eq('user_id', user.id);

    if (error) throw error;

    return new Response(JSON.stringify({ message: "Profile updated successfully" }), {
      headers: { ...headers, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...headers, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});