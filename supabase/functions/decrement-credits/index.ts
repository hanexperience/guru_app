// /supabase/functions/decrement-credits/index.ts

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0'
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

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
    if (userError || !user) throw new Error('Unauthorized');
    const userId = user.id;
    
    const { type, amount } = await req.json();
    if (!type || !amount) {
        return new Response(JSON.stringify({ error: 'Type and amount are required.' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Get current credits first to ensure we don't go below zero
    const { data: userData, error: fetchError } = await supabaseAdmin
      .from('users')
      .select('meal_planner_credits, recommendation_credits, subscription_status')
      .eq('user_id', userId)
      .single();

    if (fetchError) throw new Error('User profile not found.');

    if (userData.subscription_status === 'active' || userData.subscription_status === 'premium') {
        // This is a safeguard, the frontend should prevent this call for premium users.
        return new Response(JSON.stringify({ message: "Premium users have unlimited credits." }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    let newMealCredits = userData.meal_planner_credits;
    let newRecoCredits = userData.recommendation_credits;
    let columnToUpdate = '';
    let currentCredits = 0;

    if (type === 'meal_planner') {
        columnToUpdate = 'meal_planner_credits';
        currentCredits = userData.meal_planner_credits;
    } else if (type === 'recommendation') {
        columnToUpdate = 'recommendation_credits';
        currentCredits = userData.recommendation_credits;
    } else {
        return new Response(JSON.stringify({ error: 'Invalid credit type.' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (currentCredits < amount) {
        return new Response(JSON.stringify({ error: "Not enough credits." }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const newCreditValue = currentCredits - amount;

    const { error: updateError } = await supabaseAdmin
        .from('users')
        .update({ [columnToUpdate]: newCreditValue })
        .eq('user_id', userId);

    if (updateError) throw new Error('Failed to update credits.');
    
    if (type === 'meal_planner') {
        newMealCredits = newCreditValue;
    } else {
        newRecoCredits = newCreditValue;
    }

    return new Response(JSON.stringify({ 
        message: 'Credits updated successfully',
        newMealCredits,
        newRecoCredits
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error(`[ERROR] /decrement-credits failed: ${err.message}`);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
