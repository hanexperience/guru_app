// supabase/functions/set-admin-claim/index.ts

import { createClient } from 'npm:@supabase/supabase-js@2.39.7';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  console.log("--- set-admin-claim function invoked ---");

  try {
    const { user_id, is_admin } = await req.json();
    console.log(`Received request for user_id: ${user_id}, is_admin: ${is_admin}`);
    
    if (!user_id) {
      console.error("Error: Missing user_id parameter.");
      return new Response(
        JSON.stringify({ error: "Missing user_id parameter" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { autoRefreshToken: false, persistSession: false } }
    );
    console.log("Supabase admin client created.");

    // 1. Get the user's current app_metadata first
    console.log(`Fetching user data for user_id: ${user_id}`);
    const { data: userData, error: userError } = await supabaseAdmin.auth.admin.getUserById(user_id);

    if (userError) {
      console.error("Error fetching user:", userError);
      throw userError;
    }
    console.log("Successfully fetched user data. Current app_metadata:", userData.user.app_metadata);

    // 2. Merge the new admin status with existing metadata
    const currentAppMetadata = userData.user.app_metadata || {};
    const newAppMetadata = {
      ...currentAppMetadata,
      admin: is_admin === true || is_admin === "true"
    };
    console.log("New merged app_metadata to be saved:", newAppMetadata);

    // 3. Update the user with the merged metadata
    console.log("Attempting to update user with new metadata...");
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
      user_id,
      { app_metadata: newAppMetadata }
    );

    if (updateError) {
      console.error("Error updating user:", updateError);
      throw updateError;
    }
    console.log("Successfully updated user in the database.");
    
    return new Response(
      JSON.stringify({ success: true, message: `User ${user_id} admin status set to ${is_admin}` }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("--- Function failed with an error ---", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
