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
    // 1. Authenticate User
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Unauthorized: No Authorization header');
    const token = authHeader.replace('Bearer ', '');
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !user) throw new Error('Unauthorized: Invalid token');

    // 2. Get data from request
    const { source_plan_item_id, target_day_index, target_meal_type } = await req.json();
    if (!source_plan_item_id || target_day_index === undefined || !target_meal_type) {
      throw new Error('source_plan_item_id, target_day_index, and target_meal_type are required');
    }

    // 3. Fetch the source meal data
    const { data: sourceMeal, error: sourceError } = await supabaseAdmin
      .from('meal_plan_items')
      .select('meal_data')
      .eq('id', source_plan_item_id)
      .eq('user_id', user.id)
      .single();

    if (sourceError || !sourceMeal) throw new Error('Source meal not found or not authorized.');

    // 4. Calculate the target date
    const today = new Date();
    const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay() + 1));
    const targetDate = new Date(startOfWeek);
    targetDate.setDate(targetDate.getDate() + target_day_index);
    const targetDateStr = targetDate.toISOString().split('T')[0];
    const planWeekStr = startOfWeek.toISOString().split('T')[0];

    // 5. Create the "Leftover" meal data
    const leftoverMealData = {
      ...sourceMeal.meal_data,
      name: `${sourceMeal.meal_data.name} (Leftovers)`,
      status: 'LEFTOVER'
    };

    // 6. Upsert the leftover meal into the target slot
    const { data: updatedItem, error: upsertError } = await supabaseAdmin
      .from('meal_plan_items')
      .upsert({
        user_id: user.id,
        date: targetDateStr,
        meal_type: target_meal_type,
        meal_data: leftoverMealData,
        plan_week: planWeekStr,
      }, {
        onConflict: 'user_id, date, meal_type'
      })
      .select()
      .single();

    if (upsertError) throw upsertError;

    // 7. Return the newly created/updated meal item
    return new Response(JSON.stringify({ updatedMeal: updatedItem }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error(`[ERROR] /copy-meal-to-slot failed: ${err.message}`);
    return new Response(JSON.stringify({ error: err.message || "Failed to copy meal" }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
