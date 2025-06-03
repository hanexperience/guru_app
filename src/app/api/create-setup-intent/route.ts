// src/app/api/create-setup-intent/route.ts
import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

// 1) Init Stripe with your secret key (no CORS needed here)
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2022-11-15',
})

// 2) Init Supabase service-role client for your DB writes
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } }
)

export async function POST(request: Request) {
  // ————————————————
  // 3) Pull the user’s JWT out of the incoming header
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }
  const token = authHeader.split(' ')[1]

  // ————————————————
  // 4) Validate it via Supabase’s Auth REST API
  const authRes = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/user`,
    { headers: { Authorization: `Bearer ${token}` } }
  )

  if (!authRes.ok) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
  }
  const { id: userId } = await authRes.json()

  // ————————————————
  // 5) Fetch or create a Stripe Customer in your users table
  const { data: profile, error: profileError } = await supabaseAdmin
    .from('users')
    .select('stripe_customer_id')
    .eq('user_id', userId)
    .single()

  if (profileError) {
    return NextResponse.json({ error: profileError.message }, { status: 500 })
  }

  let customerId = profile?.stripe_customer_id
  if (!customerId) {
    const customer = await stripe.customers.create({
      metadata: { supabaseUserId: userId }
    })
    customerId = customer.id

    await supabaseAdmin
      .from('users')
      .update({ stripe_customer_id: customerId })
      .eq('user_id', userId)
  }

  // ————————————————
  // 6) Create the Checkout Session with a 30-day trial
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    line_items: [{ price: process.env.STRIPE_PRICE_ID!, quantity: 1 }],
    subscription_data: { trial_period_days: 30 },
    success_url: `${process.env.FRONTEND_URL}/billing-success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url:  `${process.env.FRONTEND_URL}/billing-success?canceled=true`
  })

  // ————————————————
  // 7) Return the session ID to the client
  return NextResponse.json({ sessionId: session.id })
}
