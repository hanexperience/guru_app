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
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized: No Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const token = authHeader.replace('Bearer ', '');

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );

    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get the start of the current week (Monday)
    const today = new Date();
    const startOfCurrentWeek = new Date(today.setDate(today.getDate() - today.getDay() + 1));
    const endOfCurrentWeek = new Date(startOfCurrentWeek);
    endOfCurrentWeek.setDate(startOfCurrentWeek.getDate() + 7);
    
    // Fetch meal items for the current week, ordered by date
    const { data: mealItems, error: queryError } = await supabaseAdmin
      .from('meal_plan_items')
      .select('id, meal_type, meal_data, date')
      .eq('user_id', user.id)
      .gte('date', startOfCurrentWeek.toISOString().split('T')[0])
      .lt('date', endOfCurrentWeek.toISOString().split('T')[0])
      .order('date');

    if (queryError) throw queryError;
    
    // Reconstruct the meal plan into the expected object structure
    const reconstructedPlan = {
      "Breakfast": new Array(7).fill(null),
      "Lunch": new Array(7).fill(null),
      "Dinner": new Array(7).fill(null),
      "Snacks": new Array(7).fill(null),
    };

    if (mealItems) {
      for (const item of mealItems) {
        const mealDate = new Date(item.date);
        const dayIndex = mealDate.getDay(); // 0 for Sunday, 6 for Saturday
        const dayIndexAdjusted = dayIndex === 0 ? 6 : dayIndex - 1; // Adjust for Monday = 0
        
        let mealObj;
        if (typeof item.meal_data === 'string') {
          mealObj = JSON.parse(item.meal_data);
        } else {
          mealObj = item.meal_data;
        }

        if (mealObj) {
          mealObj.plan_item_id = item.id;
        }

        if (item.meal_type in reconstructedPlan && dayIndexAdjusted >= 0 && dayIndexAdjusted < 7) {
          reconstructedPlan[item.meal_type][dayIndexAdjusted] = mealObj;
        }
      }
    }

    // Your Python code calls an `attach_expiries` function.
    // This logic is missing here. You might need to implement this as a separate helper
    // or as part of a more complex Deno function if needed.
    // For now, we'll return the reconstructed plan directly.
    return new Response(JSON.stringify({ meals: reconstructedPlan }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error('Caught an uncaught exception:', err.message);
    return new Response(JSON.stringify({ error: 'Failed to fetch meal plan', details: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});