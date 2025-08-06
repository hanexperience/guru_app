// /supabase/functions/update-cart-analysis/index.ts

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0'
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { 
        analysis_id,
        action,
        payload 
    } = await req.json();

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );
    
    const authHeader = req.headers.get('Authorization')!;
    const { data: { user } } = await supabaseAdmin.auth.getUser(authHeader.replace('Bearer ', ''));
    if (!user) throw new Error("User not found");

    if (!analysis_id || !action || !payload) {
        throw new Error("Missing required fields: analysis_id, action, and payload are required.");
    }

    if (action === 'log_swaps') {
        const { applied_swaps } = payload;
        const { error } = await supabaseAdmin
            .from('cart_analyses')
            .update({ applied_swaps: applied_swaps })
            .eq('id', analysis_id);
        if (error) throw error;
        return new Response(JSON.stringify({ success: true, message: 'Swaps logged successfully.' }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }

    if (action === 'apply_swap') {
        const { original_item, alternative_item } = payload;
        if (!original_item || !alternative_item) {
            throw new Error("Payload for 'apply_swap' must include original_item and alternative_item.");
        }

        const { data: analysisData, error: fetchError } = await supabaseAdmin
            .from('cart_analyses')
            .select('applied_swaps')
            .eq('id', analysis_id)
            .single();
        if (fetchError) throw fetchError;
        if (!analysisData) throw new Error(`Analysis with ID ${analysis_id} not found.`);

        const currentSwaps = analysisData.applied_swaps || [];
        const newSwapRecord = {
            original_db_id: original_item.db_id,
            original_sku: original_item.product_id,
            original_name: original_item.name,
            replacement_db_id: alternative_item.db_id,
            replacement_sku: alternative_item.product_id,
            replacement_name: alternative_item.name,
            swapped_at: new Date().toISOString(),
        };
        const newSwaps = [...currentSwaps, newSwapRecord];
        
        const { error: updateAnalysisError } = await supabaseAdmin
            .from('cart_analyses')
            .update({ applied_swaps: newSwaps })
            .eq('id', analysis_id);
        if (updateAnalysisError) throw updateAnalysisError;

        // ✅ FIX: The entire block that tried to update the non-existent 'cart_items' table has been removed.

        return new Response(JSON.stringify({ success: true, message: "Swap logged in analysis." }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }

    return new Response(JSON.stringify({ error: 'Invalid action specified.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400
    });

  } catch (err: any) {
    console.error('Full error in update-cart-analysis function:', err);
    const errorMessage = err?.message || 'An unknown error occurred.';
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});