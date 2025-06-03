// File: src/app/api/webhooks/stripe/route.ts

import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { Readable } from "stream";

// ─── 1) Tell Next.js NOT to parse the JSON body automatically ─────────────────
export const config = {
  api: {
    bodyParser: false,
  },
};

// ─── 2) Initialize Stripe (from npm) ─────────────────────────────────────────
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2022-11-15",
});

// ─── 3) Initialize Supabase Admin client (service‐role key) ────────────────────
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// ─── 4) Helper to read the raw body from NextRequest ───────────────────────────
async function buffer(readable: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of readable) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

// ─── 5) The actual handler ────────────────────────────────────────────────────
export default async function handler(req: NextRequest) {
  if (req.method !== "POST") {
    // Only accept POST
    return NextResponse.json({ error: "Method Not Allowed" }, { status: 405 });
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;
  const signature = req.headers.get("stripe-signature")!;

  // Read raw body as a Buffer so we can verify the signature
  const buf = await buffer(req.body as unknown as Readable);

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(buf, signature, webhookSecret);
  } catch (err: any) {
    console.error("⚠️ Stripe webhook signature verification failed:", err.message);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  // Handle subscription‐related events
  if (event.type.startsWith("customer.subscription")) {
    const subscription = event.data.object as Stripe.Subscription;

    try {
      // Update your Supabase “users” table by stripe_customer_id
      const { error } = await supabaseAdmin
        .from("users")
        .update({
          subscription_status: subscription.status,
          // Convert Stripe’s epoch timestamp (in seconds) to ISO string:
          current_period_end: new Date((subscription.current_period_end ?? 0) * 1000).toISOString(),
        })
        .eq("stripe_customer_id", subscription.customer as string);

      if (error) {
        console.error("❌ Supabase update error:", error);
        // You might choose to return a 500 here, but typically you still send “OK” to Stripe
      }
    } catch (supabaseErr) {
      console.error("❌ Unexpected Supabase error:", supabaseErr);
      // (Optional) Return a 500 if you want Stripe to retry
    }
  }

  // You can handle additional event types here…

  return NextResponse.json({ received: true });
}
