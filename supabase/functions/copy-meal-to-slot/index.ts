// /supabase/functions/copy-meal-to-slot/index.ts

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
    const { source_plan_item_id, target_date, target_meal_type } = await req.json();
    if (!source_plan_item_id || !target_date || !target_meal_type) {
      throw new Error("Missing source_plan_item_id, target_date, or target_meal_type");
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(req.headers.get('Authorization')!.replace('Bearer ', ''));
    if (userError || !user) throw new Error("Unauthorized");

    // 1. Fetch the source meal to copy
    const { data: sourceItem, error: sourceError } = await supabaseAdmin
      .from('meal_plan_items')
      .select('meal_id, meal_data')
      .eq('id', source_plan_item_id)
      .eq('user_id', user.id)
      .single();
    if (sourceError) throw new Error("Source meal not found.");

    // 2. Upsert the meal into the target slot with the correct date
    const { data: newItem, error: upsertError } = await supabaseAdmin
      .from('meal_plan_items')
      .upsert({
        user_id: user.id,
        date: target_date, // Use the exact date from the frontend
        meal_type: target_meal_type,
        meal_id: sourceItem.meal_id,
        meal_data: { ...sourceItem.meal_data, status: 'LEFTOVER' },
      }, {
        onConflict: 'user_id,date,meal_type'
      })
      .select('id, meal_data')
      .single();
    if (upsertError) throw upsertError;
    
    // 3. Return the newly created/updated item
    const responsePayload = {
      ...newItem.meal_data,
      plan_item_id: newItem.id
    };

    return new Response(JSON.stringify({ updatedMeal: responsePayload }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});