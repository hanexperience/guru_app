// supabase/functions/send_wrapup.ts
import { serve } from "std/server";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL         = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY     = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase: SupabaseClient = createClient(
  SUPABASE_URL,
  SERVICE_ROLE_KEY
);

serve(async (req: Request) => {
  try {
    const { user_id } = await req.json();
    if (!user_id) {
      return new Response("user_id missing", { status: 400 });
    }

    // 1) Compute wrap-up via an RPC
    const { data: wrap, error: wrapErr } = await supabase
      .rpc("compute_wrapup", { p_user_id: user_id });
    if (wrapErr) {
      return new Response(`Wrap-up error: ${wrapErr.message}`, { status: 500 });
    }

    // 2) Look up user email
    serve(async (req: Request) => {
        const { user_id } = await req.json();
        if (!user_id) return new Response("user_id missing", { status: 400 });
      
        // 1) Compute wrap-up
        const { data: wrap, error: wrapErr } = await supabase
          .rpc("compute_wrapup", { p_user_id: user_id });
        if (wrapErr) return new Response(`Wrap-up error: ${wrapErr.message}`, { status: 500 });
      
        // ── 2) Look up user email (paste your snippet here) ─────────────
        const { data: user, error: userErr } = await supabase
          .from("users")
          .select("email")       // <— grab the email column
          .eq("user_id", user_id)
          .single();
        if (userErr || !user?.email) {
          return new Response("User email not found", { status: 404 });
        }
        const userEmail = user.email;
      
        // 3) Build your HTML …
        const html = `…`;
      
        // 4) Queue via pg_mailer …
        const { error: mailErr } = await supabase
          .from("mail")
          .insert([{ to: userEmail, subject: "...", html }]);
        if (mailErr) return new Response(`Mail error: ${mailErr.message}`, { status: 500 });
      
        return new Response("Email queued", { status: 200 });
      });
      

    // 3) Build email HTML
    const html = `
      <div style="font-family:sans-serif;line-height:1.5;color:#333;">
        <h1>Your Grocery Wrap-Up 🎉</h1>
        <ul>
          <li><strong>Total spent:</strong> $${(wrap as any).total_spent}</li>
          <li><strong>Avg per trip:</strong> $${(wrap as any).average_spent_per_trip}</li>
          <li><strong>Points earned:</strong> ${(wrap as any).points}</li>
          <li><strong>Diet score:</strong> ${(wrap as any).diet_score}</li>
        </ul>
        <p>
          <a
            href="https://enjoycovered.com/grocery_unwrapped"
            style="
              display:inline-block;
              padding:12px 24px;
              background-color:#10B981;
              color:#ffffff;
              text-decoration:none;
              border-radius:6px;
              font-weight:bold;
            "
          >
            View your full Grocery Wrapped →
          </a>
        </p>
        <p>Thanks for shopping smart with Covered!</p>
      </div>
    `;

    // 4) Queue via pg_mailer
    const { error: mailErr } = await supabase
      .from("mail")
      .insert([{
        to:       user.email,
        subject:  "Your Grocery Wrap-Up is Ready!",
        html
      }]);
    if (mailErr) {
      return new Response(`Mail queue error: ${mailErr.message}`, { status: 500 });
    }

    return new Response("Email queued", { status: 200 });
  } catch (err: any) {
    return new Response(`Unexpected error: ${err.message}`, { status: 500 });
  }
});
