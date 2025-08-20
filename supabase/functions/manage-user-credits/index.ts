// /supabase/functions/manage-user-credits/index.ts

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0'
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const MEAL_PLANNER_DAILY_CREDITS = 3;
const RECOMMENDATIONS_DAILY_CREDITS = 2;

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

    const { data: userData, error: fetchError } = await supabaseAdmin
      .from('users')
      .select('subscription_status, trial_ends_at, meal_planner_credits, recommendation_credits, last_credit_reset')
      .eq('user_id', userId)
      .single();

    if (fetchError) throw new Error('User profile not found.');

    // Premium users don't have credit limitations
    if (userData.subscription_status === 'active' || userData.subscription_status === 'premium') {
      return new Response(JSON.stringify({ 
        meal_planner_credits: 'unlimited',
        recommendation_credits: 'unlimited' 
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    // If user is on trial
    const today = new Date().toISOString().split('T')[0];
    const lastReset = userData.last_credit_reset;

    let currentMealCredits = userData.meal_planner_credits;
    let currentRecoCredits = userData.recommendation_credits;

    if (lastReset !== today) {
      // Reset credits for the new day
      currentMealCredits = MEAL_PLANNER_DAILY_CREDITS;
      currentRecoCredits = RECOMMENDATIONS_DAILY_CREDITS;

      const { error: updateError } = await supabaseAdmin
        .from('users')
        .update({
          meal_planner_credits: currentMealCredits,
          recommendation_credits: currentRecoCredits,
          last_credit_reset: today
        })
        .eq('user_id', userId);

      if (updateError) {
        console.error("Failed to reset credits:", updateError);
        // Proceed with old credits if reset fails
        currentMealCredits = userData.meal_planner_credits;
        currentRecoCredits = userData.recommendation_credits;
      }
    }

    return new Response(JSON.stringify({ 
      meal_planner_credits: currentMealCredits,
      recommendation_credits: currentRecoCredits 
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error(`[ERROR] /manage-user-credits failed: ${err.message}`);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
