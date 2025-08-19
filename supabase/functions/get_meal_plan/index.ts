// /supabase/functions/get_meal_plan/index.ts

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
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(req.headers.get('Authorization')!.replace('Bearer ', ''));
    if (userError || !user) throw new Error('Unauthorized: Invalid token');

    // --- FIX: Robustly calculate the start of the current week (Monday) ---
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
    // Calculate how many days to subtract to get to the previous Monday
    const offsetToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1; 
    
    const startOfCurrentWeek = new Date(today);
    startOfCurrentWeek.setDate(today.getDate() - offsetToMonday);
    startOfCurrentWeek.setHours(0, 0, 0, 0); // Normalize to the beginning of the day

    const endOfCurrentWeek = new Date(startOfCurrentWeek);
    endOfCurrentWeek.setDate(startOfCurrentWeek.getDate() + 7);
    
    // --- Fetch meal items for the correct date range ---
    const { data: mealItems, error: queryError } = await supabaseAdmin
      .from('meal_plan_items')
      .select('id, meal_type, meal_data, date, meal_id')
      .eq('user_id', user.id)
      .gte('date', startOfCurrentWeek.toISOString().split('T')[0])
      .lt('date', endOfCurrentWeek.toISOString().split('T')[0])
      .order('date');

    if (queryError) throw queryError;
    
    const reconstructedPlan = {};
    if (mealItems) {
      for (const item of mealItems) {
        if (!reconstructedPlan[item.meal_type]) {
          reconstructedPlan[item.meal_type] = new Array(7).fill(null);
        }

        let mealDataAsObject = item.meal_data;
        if (typeof item.meal_data === 'string') {
          try {
            mealDataAsObject = JSON.parse(item.meal_data);
          } catch (e) {
            console.error('Failed to parse meal_data string:', item.meal_data);
            continue;
          }
        }
        
        const mealDate = new Date(item.date + 'T00:00:00Z');
        const dayIndex = mealDate.getUTCDay();
        const dayIndexAdjusted = dayIndex === 0 ? 6 : dayIndex - 1;
        
        const mealObj = {
          ...mealDataAsObject,
          id: item.meal_id,
          plan_item_id: item.id
        };

        if (reconstructedPlan[item.meal_type] && dayIndexAdjusted >= 0 && dayIndexAdjusted < 7) {
          reconstructedPlan[item.meal_type][dayIndexAdjusted] = mealObj;
        }
      }
    }

    return new Response(JSON.stringify({ meals: reconstructedPlan }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error('Caught an uncaught exception in get_meal_plan:', err.message);
    return new Response(JSON.stringify({ error: 'Failed to fetch meal plan', details: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});