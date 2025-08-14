import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const EATEN_OUT_MEAL = {
  name: "Dining Out",
  calories: 0,
  protein: 0,
  carbs: 0,
  fats: 0,
  ingredients: [],
  instructions: "This meal was eaten at a restaurant or outside the home.",
  status: "EATEN_OUT"
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Unauthorized: No Authorization header');
    const token = authHeader.replace('Bearer ', '');

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );

    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !user) throw new Error('Unauthorized: Invalid token');

    const { plan_item_id, status, meal_type, day_index } = await req.json();

    if (!status) {
      return new Response(JSON.stringify({ error: 'status is required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!plan_item_id && (meal_type === undefined || day_index === undefined)) {
        return new Response(JSON.stringify({ error: 'meal_type and day_index are required for new items' }), {
            status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }

    let updatedMealData;
    switch (status) {
      case 'eaten_out':
        updatedMealData = EATEN_OUT_MEAL;
        break;
      default:
        return new Response(JSON.stringify({ error: 'Invalid status provided' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }

    let data, error;

    if (plan_item_id) {
      // UPDATE logic for existing items
      ({ data, error } = await supabaseAdmin
        .from('meal_plan_items')
        .update({ meal_data: updatedMealData })
        .eq('id', plan_item_id)
        .eq('user_id', user.id)
        .select()
        .single()
      );
    } else {
      // --- FIX: Calculate the date from day_index for new items ---
      const today = new Date();
      // JavaScript's getDay() is Sun=0, Mon=1, etc. Let's align with your backend's Mon=0 week.
      const todayAsBackendIndex = (today.getDay() === 0) ? 6 : today.getDay() - 1;
      const dayDifference = day_index - todayAsBackendIndex;
      
      const targetDate = new Date(today);
      targetDate.setDate(today.getDate() + dayDifference);
      
      // Format as 'YYYY-MM-DD' for the database
      const dateForDb = targetDate.toISOString().split('T')[0];

      // INSERT logic for new items using the correct 'date' column
      ({ data, error } = await supabaseAdmin
        .from('meal_plan_items')
        .insert({
            user_id: user.id,
            meal_data: updatedMealData,
            meal_type: meal_type,
            date: dateForDb // Use the calculated date here
        })
        .select()
        .single()
      );
    }
    
    if (error) throw error;

    return new Response(JSON.stringify({ updatedMeal: data }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error(`[ERROR] /update-meal-status failed: ${err.message}`);
    return new Response(JSON.stringify({ error: err.message || "Failed to update meal status" }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});