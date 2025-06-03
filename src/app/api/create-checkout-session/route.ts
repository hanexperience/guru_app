// File: src/app/api/create-checkout-session/route.ts

import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

// ─── Initialize Stripe at top‐level (Stripe only needs STRIPE_SECRET_KEY) ─────────────────
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2022-11-15",
});

// ─── Helper: return a Supabase admin client on first call ────────────────────────────────
let supabaseAdmin: SupabaseClient | null = null;
function getSupabaseAdmin(): SupabaseClient {
  if (!supabaseAdmin) {
    // At build‐time this code won’t run; only when POST() executes at runtime
    supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
  }
  return supabaseAdmin;
}

export async function POST(request: Request) {
  // 1) Authenticate the user via their JWT
  const auth = request.headers.get("authorization")?.split("Bearer ")[1];
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2) Verify JWT & get user ID
  const userRes = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/user`,
    {
      headers: { Authorization: `Bearer ${auth}` },
    }
  );
  if (!userRes.ok) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }
  const { id: userId } = await userRes.json();

  // ── 3) Only now, create/use Supabase admin client ───────────────────────────────────
  const sb = getSupabaseAdmin();
  const { data: profile, error: selectErr } = await sb
    .from("users")
    .select("stripe_customer_id")
    .eq("user_id", userId)
    .single();
  if (selectErr) {
    console.error("Supabase select error:", selectErr);
    return NextResponse.json(
      { error: "Unable to fetch user profile" },
      { status: 500 }
    );
  }

  let customerId = profile?.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create({
      metadata: { supabaseUserId: userId },
    });
    customerId = customer.id;

    const { error: updateErr } = await sb
      .from("users")
      .update({ stripe_customer_id: customerId })
      .eq("user_id", userId);

    if (updateErr) {
      console.error("Supabase update error:", updateErr);
      // (You can choose whether to fail here or continue to checkout)
    }
  }

  // ── 4) Create Stripe Checkout Session ─────────────────────────────────────────────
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
