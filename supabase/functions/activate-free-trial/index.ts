import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
import Stripe from 'npm:stripe';


const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2022-11-15',
  httpClient: Stripe.createFetchHttpClient(),
});

const STRIPE_PRODUCT_PRICE_ID = Deno.env.get('STRIPE_PRODUCT_PRICE_ID')!;
const TRIAL_PERIOD_DAYS = 30; // Matches your Python code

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
    const userEmail = user.email!;

    // 1. Check if user already has a Stripe Customer ID
    const { data: userData, error: userDbError } = await supabaseAdmin
      .from('users')
      .select('stripe_customer_id, subscription_status')
      .eq('user_id', userId)
      .maybeSingle();

    if (userDbError) throw userDbError;

    let customerId = userData?.stripe_customer_id;

    if (customerId) {
        // Check if already subscribed or trialing
        if (userData?.subscription_status === 'active' || userData?.subscription_status === 'trialing') {
            return new Response(JSON.stringify({ message: "User already has an active or trialing subscription." }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
    } else {
        // Create a new customer in Stripe if not found
        const customer = await stripe.customers.create({
            email: userEmail,
            metadata: { supabase_user_id: userId }
        });
        customerId = customer.id;
        
        // Update Supabase with the new Stripe customer ID
        const { error: updateError } = await supabaseAdmin
            .from('users')
            .update({ stripe_customer_id: customerId })
            .eq('user_id', userId);
        if (updateError) throw updateError;
    }
    
    // 2. Create a Subscription in Stripe with a trial period
    const subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [{ price: STRIPE_PRODUCT_PRICE_ID }],
        trial_period_days: TRIAL_PERIOD_DAYS,
        metadata: { supabase_user_id: userId }
    });

    // 3. Update Supabase with the new subscription details
    const { error: updateSubError } = await supabaseAdmin
        .from('users')
        .update({
            stripe_subscription_id: subscription.id,
            subscription_status: subscription.status,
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