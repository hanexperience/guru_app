// src/app/api/send-wrapup/route.ts
import { NextResponse } from "next/server";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

// 1) Instantiate an admin Supabase client using your Service Role key
const supaAdmin: SupabaseClient = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    // 2) Pull user_id from the JSON body
    const { user_id } = await req.json() as { user_id?: string };
    if (!user_id) {
      return NextResponse.json(
        { error: "user_id missing" },
        { status: 400 }
      );
    }

    // 3) Invoke your Edge Function with that user_id
    const { error: funcErr } = await supaAdmin.functions.invoke(
      "send_wrapup",
      { body: JSON.stringify({ user_id }) }
    );
    if (funcErr) {
      console.error("Edge Function error:", funcErr);
      return NextResponse.json(
        { error: funcErr.message },
        { status: 500 }
      );
    }

    // 4) Success
    return NextResponse.json({ message: "Email queued" });
  } catch (err: any) {
    console.error("Unexpected error in /api/send-wrapup:", err);
    return NextResponse.json(
      { error: err.message || "Unknown error" },
      { status: 500 }
    );
  }
}
