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
    const userId = user.id;

    // 1. Fetch pantry items from predicted_groceries
    const { data: pantryItemsData, error: pantryError } = await supabaseAdmin
      .from("predicted_groceries")
      .select("item_name")
      .eq("user_id", userId);

    if (pantryError) {
      console.error(`[ERROR] Failed to fetch pantry items: ${pantryError.message}`);
      throw new Error("Failed to fetch pantry items.");
    }
    const pantryItems = new Set((pantryItemsData || []).map(row => row.item_name));

    // 2. Fetch meal plan items for today
    const todayDate = new Date().toISOString().split('T')[0];
    const { data: mealRows, error: mealsError } = await supabaseAdmin
      .from("meal_plan_items")
      .select("meal_data")
      .eq("user_id", userId)
      .eq("date", todayDate);

    if (mealsError) {
      console.error(`[ERROR] Failed to fetch meal plan items: ${mealsError.message}`);
      throw new Error("Failed to fetch meal plan items.");
    }

    // 3. Process meal plan data to find used ingredients
    const usedItems = new Set<string>();
    (mealRows || []).forEach(row => {
      let meal;
      try {
        // meal_data might be a JSON object or string
        meal = typeof row.meal_data === 'string' ? JSON.parse(row.meal_data) : row.meal_data;
      } catch (e) {
        console.error(`[ERROR] Failed to parse meal_data: ${e.message}`);
        return;
      }
      
      const ingredients = meal?.ingredients || [];
      ingredients.forEach(ing => {
        if (typeof ing === 'object' && ing !== null && 'name' in ing) {
          usedItems.add(ing.name);
        } else if (typeof ing === 'string') {
          usedItems.add(ing);
        }
      });
    });

    // 4. Calculate unused items
    const unused = [...pantryItems].filter(item => !usedItems.has(item));
    
    return new Response(JSON.stringify({ unusedIngredients: unused }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error('Caught an uncaught exception:', err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});