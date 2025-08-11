import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// This is a special meal object to represent a meal that was eaten out.
// It helps in distinguishing it from an empty slot (null)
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
    // 1. Authenticate the user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Unauthorized: No Authorization header');
    const token = authHeader.replace('Bearer ', '');

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );

    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !user) throw new Error('Unauthorized: Invalid token');

    // 2. Get the request body
    const { plan_item_id, status } = await req.json();
    if (!plan_item_id || !status) {
      return new Response(JSON.stringify({ error: 'plan_item_id and status are required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let updatedMealData;

    // 3. Determine the update based on the status
    switch (status) {
      case 'eaten_out':
        updatedMealData = EATEN_OUT_MEAL;
        break;
      // Future case for 'skipped' or other statuses can be added here
      // case 'skipped':
      //   updatedMealData = SKIPPED_MEAL_OBJECT;
      //   break;
      default:
        return new Response(JSON.stringify({ error: 'Invalid status provided' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }

    // 4. Update the meal_plan_items table
    const { data, error } = await supabaseAdmin
      .from('meal_plan_items')
      .update({ meal_data: updatedMealData })
      .eq('id', plan_item_id)
      .eq('user_id', user.id)
      .select()
      .single();

    if (error) throw error;

    // 5. Return the updated meal data
    return new Response(JSON.stringify({ updatedMeal: data }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error(`[ERROR] /update-meal-status failed: ${err.message}`);
    return new Response(JSON.stringify({ error: err.message || "Failed to update meal status" }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
