// /supabase/functions/copy-meal-to-slot/index.ts

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    
    const userAuthClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_ANON_KEY') ?? '',
        { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );
    const { data: { user } } = await userAuthClient.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    const { source_meal_id, target_date, target_meal_type, meal_data } = await req.json();

    // Upsert the meal plan item for the target slot
    const { data: upsertedItem, error } = await supabaseAdmin
      .from('meal_plan_items')
      .upsert({
        user_id: user.id,
        meal_id: source_meal_id,
        date: target_date,
        meal_type: target_meal_type,
        meal_data: meal_data,
      }, {
        onConflict: 'user_id, date, meal_type',
      })
      .select()
      .single();
    
    if (error) throw error;

    return new Response(JSON.stringify({ success: true, updatedItem: upsertedItem }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});

