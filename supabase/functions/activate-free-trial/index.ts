// /supabase/functions/activate-free-trial/index.ts

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
import Stripe from 'npm:stripe';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Initialize Stripe client using secrets stored in your Supabase project
const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2022-11-15',
  httpClient: Stripe.createFetchHttpClient(),
});

const STRIPE_PRODUCT_PRICE_ID = Deno.env.get('STRIPE_PRODUCT_PRICE_ID')!;
const TRIAL_PERIOD_DAYS = 30;

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // --- START DEBUG LOGGING ---
    // Log all incoming headers to help diagnose the 401 error.
    const headersObject = {};
    for (const [key, value] of req.headers.entries()) {
      headersObject[key] = value;
    }
    console.log('Incoming request headers:', JSON.stringify(headersObject, null, 2));
    // --- END DEBUG LOGGING ---

    // 1. Create a Supabase admin client to perform privileged operations
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );

    // 2. Securely get user details from the JWT in the Authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Unauthorized: Missing Authorization header');
    }
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);

    if (userError || !user) {
      throw new Error('Unauthorized: Invalid or expired token');
    }

    const userId = user.id;
    const userEmail = user.email;

    if (!userEmail) {
        throw new Error('User email is missing, cannot create Stripe customer.');
    }

    // 3. Check your database to see if the user already has a Stripe Customer ID
    const { data: userData, error: userDbError } = await supabaseAdmin
      .from('users')
      .select('stripe_customer_id, subscription_status')
      .eq('user_id', userId)
      .maybeSingle();

    if (userDbError) throw userDbError;

    let customerId = userData?.stripe_customer_id;

    // 4. Check if the user already has an active or trialing subscription
    if (userData?.subscription_status === 'active' || userData?.subscription_status === 'trialing') {
        return new Response(JSON.stringify({ message: "User already has an active or trialing subscription." }), { 
            status: 200, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        });
    }

    // 5. If the user is not a Stripe customer yet, create one
    if (!customerId) {
        const customer = await stripe.customers.create({
            email: userEmail,
            metadata: { supabase_user_id: userId } // Link Stripe customer to Supabase user
        });
        customerId = customer.id;
        
        // Save the new Stripe customer ID back to your Supabase users table
        const { error: updateError } = await supabaseAdmin
            .from('users')
            .update({ stripe_customer_id: customerId })
            .eq('user_id', userId);
        if (updateError) throw updateError;
    }
    
    // 6. Create the subscription in Stripe with a free trial period
    const subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [{ price: STRIPE_PRODUCT_PRICE_ID }],
        trial_period_days: TRIAL_PERIOD_DAYS,
        metadata: { supabase_user_id: userId }
    });

    // 7. Update your 'users' table with the new subscription details from Stripe
    const { error: updateSubError } = await supabaseAdmin
        .from('users')
        .update({
            stripe_subscription_id: subscription.id,
            subscription_status: subscription.status, // This will be 'trialing'
            trial_ends_at: new Date(subscription.trial_end! * 1000).toISOString(),
        })
        .eq('user_id', userId);
    if (updateSubError) throw updateSubError;

    console.log(`Free trial activated for user ${userId}. Subscription ID: ${subscription.id}, Status: ${subscription.status}`);
    
    return new Response(JSON.stringify({ message: "Free trial activated successfully", subscriptionStatus: subscription.status }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error('Error activating free trial:', err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
