// src/app/api/create-checkout-session/route.ts
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

// Initialize Stripe (this is fine at top-level because it only needs STRIPE_SECRET_KEY)
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2022-11-15" });

export async function POST(request: Request) {
  // 1) Authenticate the user (your existing code)…
  const auth = request.headers.get("authorization")?.split("Bearer ")[1];
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2) Verify JWT & get user ID (your existing code)…
  const userRes = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/user`,
    { headers: { Authorization: `Bearer ${auth}` } }
  );
  if (!userRes.ok) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }
  const { id: userId } = await userRes.json();

  // ── Only now create Supabase admin client ─────────────────────────
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // 3) Lookup or create Stripe Customer (your existing code)…
  const { data: profile } = await supabaseAdmin
    .from("users")
    .select("stripe_customer_id")
    .eq("user_id", userId)
    .single();

  let customerId = profile?.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create({
      metadata: { supabaseUserId: userId },
    });
    customerId = customer.id;
    await supabaseAdmin
      .from("users")
      .update({ stripe_customer_id: customerId })
      .eq("user_id", userId);
  }

  // 4) Create Stripe Checkout Session (your existing code)…
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    line_items: [{ price: process.env.STRIPE_PRICE_ID!, quantity: 1 }],
    subscription_data: { trial_period_days: 30 },
    success_url: `${process.env.FRONTEND_URL}/billing-success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.FRONTEND_URL}/billing?canceled=true`,
  });

  return NextResponse.json({ sessionId: session.id });
}
