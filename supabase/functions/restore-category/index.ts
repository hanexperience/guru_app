// supabase/functions/restore-category/index.ts
import { createClient } from 'npm:@supabase/supabase-js@2.39.7';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  console.log("--- restore-category function invoked ---");

  try {
    const { blocklist_id } = await req.json();
    console.log(`[Debug] Received blocklist_id: ${blocklist_id}`);
    if (!blocklist_id) throw new Error('Blocklist ID is required.');

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );
    console.log("[Debug] Supabase admin client created.");

    // 1. Get the details of the category to restore
    console.log(`[Debug] Fetching details for blocklist item ID: ${blocklist_id}`);
    const { data: blocklistItem, error: fetchError } = await supabaseAdmin
      .from('category_blocklist')
      .select('name, level, parent_id, store_specific')
      .eq('id', blocklist_id)
      .single();

    if (fetchError) {
      console.error("[Debug] Error fetching from blocklist:", fetchError);
      throw fetchError;
    }
    console.log("[Debug] Successfully fetched blocklist item:", blocklistItem);

    // --- FIX IS HERE ---
    // Check if the essential 'level' data exists before trying to insert.
    if (blocklistItem.level === null || blocklistItem.level === undefined) {
      throw new Error(`Cannot restore "${blocklistItem.name}". It was blacklisted with an older version. Please remove it from the blacklist manually.`);
    }
    // --- END OF FIX ---

    // 2. Re-insert the category into the main categories table
    console.log("[Debug] Attempting to re-insert category into 'categories' table.");
    const { error: insertError } = await supabaseAdmin
      .from('categories')
      .insert({
        name: blocklistItem.name,
        level: blocklistItem.level,
        parent_id: blocklistItem.parent_id,
        store_specific: blocklistItem.store_specific
      });
    
    if (insertError) {
      console.error("[Debug] Error inserting into 'categories' table:", insertError);
      throw insertError;
    }
    console.log("[Debug] Successfully inserted category.");

    // 3. Delete the entry from the blocklist now that it's restored
    console.log(`[Debug] Attempting to delete blocklist item ID: ${blocklist_id}`);
    const { error: deleteError } = await supabaseAdmin
      .from('category_blocklist')
      .delete()
      .eq('id', blocklist_id);
    
    if (deleteError) {
      console.error("[Debug] Error deleting from blocklist:", deleteError);
      throw deleteError;
    }
    console.log("[Debug] Successfully deleted blocklist item.");

    return new Response(JSON.stringify({ message: `Restored category '${blocklistItem.name}'.` }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error("[Debug] Function failed with an error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
