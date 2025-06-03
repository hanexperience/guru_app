import { serve } from 'https://deno.land/x/sift@0.5.0/mod.ts';
import Stripe from 'https://esm.sh/stripe@11.2.0?target=deno';

// Allow calls from localhost (dev) and your live domain
const CORS_HEADERS = {
  'Access-Control-Allow-Origin' : '*',             
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
};

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2022-11-15',
});

serve(async (req) => {
  // preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  // authenticate user
  const jwt = req.headers.get('authorization')?.split('Bearer ')[1];
  if (!jwt) {
    return new Response('Unauthorized', { status: 401, headers: CORS_HEADERS });
  }

  const authRes = await fetch(
    `https://${Deno.env.get('SUPABASE_PROJECT_REF')}.supabase.co/auth/v1/user`,
    { headers: { Authorization: `Bearer ${jwt}` } }
  );
  if (!authRes.ok) {
    return new Response('Forbidden', { status: 403, headers: CORS_HEADERS });
  }
  const { id: supabaseUserId } = await authRes.json();

  // lookup or create Stripe customer
  const sbRes = await fetch(
    `https://${Deno.env.get('SUPABASE_PROJECT_REF')}.supabase.co/rest/v1/users?select=stripe_customer_id&user_id=eq.${supabaseUserId}`,
    {
      headers: {
        Authorization: `Bearer ${Deno.env.get('SERVICE_ROLE_KEY')}`,
        apikey:      Deno.env.get('SUPABASE_ANON_KEY')!,
      },
    }
  );
  const users = (await sbRes.json()) as { stripe_customer_id: string | null }[];
  let customerId = users[0]?.stripe_customer_id;

  if (!customerId) {
    const customer = await stripe.customers.create({ metadata: { supabaseUserId } });
    customerId = customer.id;
    // persist to Supabase
    await fetch(
      `https://${Deno.env.get('SUPABASE_PROJECT_REF')}.supabase.co/rest/v1/users?user_id=eq.${supabaseUserId}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${Deno.env.get('SERVICE_ROLE_KEY')}`,
          apikey:      Deno.env.get('SUPABASE_ANON_KEY')!,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ stripe_customer_id: customerId }),
      }
    );
  }

  // create checkout session
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    line_items: [{ price: Deno.env.get('STRIPE_PRICE_ID')!, quantity: 1 }],
    subscription_data: { trial_period_days: 30 },
    success_url: `${Deno.env.get('FRONTEND_URL')}/billing-success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url:  `${Deno.env.get('FRONTEND_URL')}/billing-success?canceled=true`,
  });

  // respond with CORS headers
  return new Response(
    JSON.stringify({ sessionId: session.id }),
    { status: 200, headers: {
        ...CORS_HEADERS,
        'Content-Type': 'application/json'
    }}
  );
});
