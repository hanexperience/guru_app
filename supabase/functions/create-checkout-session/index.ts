// supabase/functions/create-checkout-session/index.ts

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts';
import Stripe from 'npm:stripe';


const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2022-11-15',
  httpClient: Stripe.createFetchHttpClient(),
});

const STRIPE_PRODUCT_PRICE_ID = Deno.env.get('STRIPE_PRODUCT_PRICE_ID')!;

serve(async (req) => {
  // ==================== START OF FIX ====================
  // NEW: Dynamically handle CORS headers based on the request origin.
  // This is the crucial part that solves the CORS error.

  const allowedOrigins = [
    'http://127.0.0.1:3000',
    'http://localhost:3000',
    'http://localhost',
    'capacitor://localhost',
    'https://enjoycovered.com' // <-- IMPORTANT: Add your production URL here!
  ];
  const origin = req.headers.get('Origin') || '';
  const corsHeaders = {
    'Access-Control-Allow-Origin': allowedOrigins.includes(origin) ? origin : allowedOrigins[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Credentials': 'true',
  };

  // This handles the browser's preflight request with the correct headers.
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  // ===================== END OF FIX =====================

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

    // 1. Check if customer already exists in Stripe
    const { data: userData, error: userDbError } = await supabaseAdmin
      .from('users')
      .select('stripe_customer_id')
      .eq('user_id', userId)
      .single();

    if (userDbError) throw userDbError;

    let customerId = userData?.stripe_customer_id;

    if (!customerId) {
      // Create a new Stripe customer if one doesn't exist
      const customer = await stripe.customers.create({
        email: userEmail,
        metadata: { supabase_user_id: userId }
      });
      customerId = customer.id;
      
      // Save the new Stripe customer ID back to your Supabase users table
      const { error: updateError } = await supabaseAdmin
        .from('users')
        .update({ stripe_customer_id: customerId })
        .eq('user_id', userId);
      if (updateError) throw updateError;
    }

    // 2. Create a Stripe Checkout Session
    const checkoutSession = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [
        {
          price: STRIPE_PRODUCT_PRICE_ID,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: "https://enjoycovered.com/dashboard?session_id={CHECKOUT_SESSION_ID}",
      cancel_url: "https://enjoycovered.com/dashboard",
      metadata: { supabase_user_id: userId },
    });

    return new Response(JSON.stringify({ sessionId: checkoutSession.id }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    console.error('Error creating checkout session:', err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});