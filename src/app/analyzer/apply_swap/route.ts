// src/app/analyzer/apply_swap/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'

interface CartItemSwapRef {
  db_id: number;          // Internal DB ID of the product (e.g., from grocery_products.id or grocery_items.id)
  product_id: string;     // Vendor-specific SKU (e.g., Woolworths product code)
  name?: string;          // Product name
  price?: number;         // Product price
  image_url?: string;     // Product image URL
  vendor?: 'woolworths' | 'coles'; // The vendor of this item
  // Add any other fields that alternative_item might provide and cart_items stores
}

export async function POST(req: NextRequest) {
  try {
    const {
      analysis_id,
      user_id,
      original_item,     // Details of the item being replaced
      alternative_item,  // Details of the new item
    } = await req.json() as {
      analysis_id:      number;
      user_id:          string;
      original_item:    CartItemSwapRef; 
      alternative_item: CartItemSwapRef; 
    };

    // Validate essential inputs
    if (!analysis_id || !user_id || 
        !original_item?.product_id || // Must have the original vendor SKU to find it in cart_items
        !alternative_item?.product_id || !alternative_item?.name || alternative_item?.price === undefined ||
        alternative_item?.db_id === undefined // Ensure new item's internal db_id is present
       ) {
      console.error('[apply_swap] Missing required fields:', { analysis_id, user_id, original_item, alternative_item });
      return NextResponse.json({ error: 'Missing required fields for swap (analysis_id, user_id, original_item.product_id, alternative_item details including product_id, db_id, name, price).' }, { status: 400 });
    }

    console.log('[apply_swap] Request received:', { analysis_id, user_id, original_item, alternative_item });

    // 1) Pull existing applied_swaps from the cart_analyses table
    const { data: analysisRow, error: fetchErr } = await supabase
      .from('cart_analyses') 
      .select('applied_swaps')
      .eq('id', analysis_id)
      .single();

    if (fetchErr || !analysisRow) {
      console.error(`[apply_swap] Could not load existing swaps for analysis_id: ${analysis_id}. Error:`, fetchErr);
      throw new Error(`Could not load existing swaps: ${fetchErr?.message || 'Analysis record not found'}`);
    }

    const currentSwaps = (analysisRow.applied_swaps as any[]) || [];

    // 2) Append the new swap to the analysis record
    const newSwaps = [
      ...currentSwaps,
      {
        original_db_id: original_item.db_id,
        original_sku: original_item.product_id,
        original_name: original_item.name, // Capture original name for better history
        replacement_db_id: alternative_item.db_id,
        replacement_sku: alternative_item.product_id,
        replacement_name: alternative_item.name,
        replacement_price: alternative_item.price,
        replacement_vendor: alternative_item.vendor,
        swapped_at: new Date().toISOString(),
      }
    ];

    const { error: updateAnalysisErr } = await supabase
      .from('cart_analyses') 
      .update({ applied_swaps: newSwaps })
      .eq('id', analysis_id);

    if (updateAnalysisErr) {
      console.error('[apply_swap] Error updating cart_analyses:', updateAnalysisErr);
      throw updateAnalysisErr;
    }
    console.log(`[apply_swap] Successfully updated cart_analyses for ID: ${analysis_id}`);

    // 3) Update the item in the user’s cart table (e.g., `cart_items`)
    // This section updates the cart item record to reflect the NEW item.
    
    const updatePayload: Record<string, any> = {
      product_id: alternative_item.product_id, // The new vendor SKU
      item_name: alternative_item.name,        // Ensure 'item_name' matches your cart_items column
      price: alternative_item.price,
      // Optional fields - only update if provided by alternative_item
      ...(alternative_item.image_url !== undefined && { image_url: alternative_item.image_url }),
      ...(alternative_item.vendor !== undefined && { vendor: alternative_item.vendor }),
      // CRITICAL: Update the reference to the master product's internal db_id.
      // Assuming your cart_items table has a column like 'master_db_id' or 'item_db_id'
      // that should store the alternative_item.db_id. Adjust column name as needed.
      master_item_db_id: alternative_item.db_id, 
    };
    
    // Note: The quantity of the item in the cart is typically managed on the client-side 
    // when the swap occurs (e.g., original item quantity set to 0, new item quantity set).
    // If this backend route should also reset/set quantity, add it to updatePayload.

    console.log(`[apply_swap] Attempting to update cart_items for user ${user_id}:`);
    console.log(`[apply_swap] Finding by original product_id (vendor SKU): ${original_item.product_id}`);
    console.log(`[apply_swap] Updating with payload:`, updatePayload);

    // We are matching based on `user_id` and the *original item's vendor SKU*
    const { error: cartUpdateErr, data: cartUpdateData, count: cartUpdateCount } = await supabase
      .from('cart_items') // Make sure 'cart_items' is your actual table name
      .update(updatePayload)
      .eq('user_id', user_id)
      .eq('product_id', original_item.product_id) // Matches the item to be replaced using its OLD vendor SKU
      .select(); 

    if (cartUpdateErr) {
      console.error('[apply_swap] Error updating cart_items:', cartUpdateErr);
      throw cartUpdateErr;
    }

    console.log(`[apply_swap] Cart items updated. Matched rows: ${cartUpdateCount}. Updated data:`, cartUpdateData);
    if (cartUpdateCount === 0) {
        console.warn(`[apply_swap] WARNING: No cart_items rows were updated for user_id: ${user_id} and original_item.product_id: ${original_item.product_id}. This means the original item was not found in the cart using its vendor SKU. Ensure the product_id in cart_items matches the original_item.product_id (vendor SKU) sent from the client for the item being replaced.`);
    }

    return NextResponse.json({ success: true, applied_swaps: newSwaps, updated_cart_item_count: cartUpdateCount });

  } catch (err: any) {
    console.error('🛑 apply_swap route error:', err.message, err);
    return NextResponse.json({ error: err.message || 'An unexpected error occurred during apply_swap.' }, { status: 500 });
  }
}
