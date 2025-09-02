// supabase/functions/update-social-links/index.ts

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
import { corsHeaders } from '../_shared/cors.ts';

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // 1. Get the user ID from the token to prove they are logged in
    const authHeader = req.headers.get('Authorization');
    const { data: { user: callingUser } } = await supabaseAdmin.auth.getUser(authHeader?.replace('Bearer ', ''));
    if (!callingUser) throw new Error('Invalid token: User not found.');
    
    // FIX: Instead of checking the token, fetch the LATEST user data from the database.
    const { data: { user: freshUserData }, error: fetchError } = await supabaseAdmin.auth.admin.getUserById(callingUser.id);
    if (fetchError) throw fetchError;

    // This is the new, more reliable security check.
    if (freshUserData.app_metadata?.admin !== true) {
      throw new Error('Access denied: This action requires admin privileges.');
    }

    const { instagram_url, facebook_url, twitter_url } = await req.json();

    const linksToUpsert = [
      { platform: 'instagram', url: instagram_url },
      { platform: 'facebook', url: facebook_url },
      { platform: 'twitter', url: twitter_url },
    ].filter(link => link.url);

    if (linksToUpsert.length > 0) {
      const { error } = await supabaseAdmin.from('social_links').upsert(linksToUpsert);
      if (error) throw error;
    }

    return new Response(JSON.stringify({ message: 'Social links updated successfully!' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 401, // Use 401 for unauthorized access
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});