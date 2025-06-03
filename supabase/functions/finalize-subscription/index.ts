import { serve } from 'https://deno.land/x/sift@0.5.0/mod.ts';
import Stripe from 'https://esm.sh/stripe@11.2.0?target=deno';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2022-11-15',
});

serve(async (req) => {
  // 1) Auth + get user_id
  const jwt = req.headers.get('authorization')?.split('Bearer ')[1];
  if (!jwt) return new Response('Unauthorized', { status: 401 });

  const userRes = await fetch(
    `https://${Deno.env.get('SUPABASE_PROJECT_REF')}.supabase.co/auth/v1/user`,
    { headers: { Authorization: `Bearer ${jwt}` } }
  );
  if (!userRes.ok) return new Response('Forbidden', { status: 403 });
  const { id: supabaseUserId } = await userRes.json();

  // 2) Get the setup_intent from the query
  const url = new URL(req.url);
  const setupIntentId = url.searchParams.get('setup_intent');
  if (!setupIntentId) {
    return new Response('Missing setup_intent', { status: 400 });
  }

  // 3) Retrieve the SetupIntent to find customer & payment method
  const setupIntent = await stripe.setupIntents.retrieve(setupIntentId);
  const customerId = setupIntent.customer as string;
  const paymentMethod = setupIntent.payment_method as string;

  // 4) Create the subscription (with trial_days already on the price if you set it there)
  const subscription = await stripe.subscriptions.create({
    customer: customerId,
    items: [{ price: Deno.env.get('STRIPE_PRICE_ID')! }],
    default_payment_method: paymentMethod,
    // If you didn't set trial_period_days on the Price itself:
    trial_period_days: 30,
  });

  // 5) Update Supabase user record
  await fetch(
    `https://${Deno.env.get('SUPABASE_PROJECT_REF')}.supabase.co/rest/v1/users?user_id=eq.${supabaseUserId}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${Deno.env.get('SERVICE_ROLE_KEY')}`,
        apikey: Deno.env.get('SUPABASE_ANON_KEY')!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        stripe_subscription_id: subscription.id,
        subscription_status: subscription.status,
        current_period_end: new Date(subscription.current_period_end! * 1000).toISOString(),
      }),
    }
  );

  // 6) Redirect to a friendly page or just return OK
  return Response.redirect(`${Deno.env.get('FRONTEND_URL')}/billing-success?sub=${subscription.id}`, 303);
});
