// /supabase/functions/get-embedding/index.ts

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const EMBEDDING_URL = Deno.env.get("EMBEDDING_SERVICE_URL");

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    if (!EMBEDDING_URL) {
      throw new Error("EMBEDDING_SERVICE_URL is not set.");
    }
    
    const { input } = await req.json();
    if (!input) {
      throw new Error("No 'input' provided.");
    }

    // Call your dedicated Python embedding service
    const response = await fetch(`${EMBEDDING_URL}/embed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: input })
    });

    if (!response.ok) {
      throw new Error(`Embedding service failed: ${await response.text()}`);
    }

    // This will now correctly receive the full array
    const data = await response.json();

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in get-embedding function:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});