import { serve } from 'https://deno.land/x/sift@0.5.0/mod.ts'
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2022-11-15' })
const supabaseAdmin = createClient(
  Deno.env.get('NEXT_PUBLIC_SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)
const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')!

serve(async (req) => {
  const payload = await req.text()
  const sig     = req.headers.get('stripe-signature')!
  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(payload, sig, webhookSecret)
  } catch(err) {
    return new Response(`Webhook Error: ${err.message}`, { status: 400 })
  }

  if (event.type.startsWith('customer.subscription')) {
    const sub = event.data.object as Stripe.Subscription
    // update your user by stripe_customer_id
    await supabaseAdmin
      .from('users')
      .update({
        subscription_status: sub.status,
        current_period_end: new Date(sub.current_period_end! * 1000).toISOString()
      })
      .eq('stripe_customer_id', sub.customer as string)
  }

  return new Response('OK')
})
