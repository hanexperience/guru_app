// src/app/analyzer/apply_swap/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'

export async function POST(req: NextRequest) {
  try {
    const {
      analysis_id,
      user_id,
      original_item,
      alternative_item
    } = await req.json() as {
      analysis_id:      number
      user_id:          string
      original_item:    { product_id: string; /*…*/ }
      alternative_item: { product_id: string; /*…*/ }
    }

    // 1) Pull existing applied_swaps
    const { data: row, error: fetchErr } = await supabase
      .from('cart_analysys')
      .select('applied_swaps')
      .eq('id', analysis_id)
      .single()

    if (fetchErr || !row) {
      throw new Error('Could not load existing swaps')
    }

    const currentSwaps = row.applied_swaps as any[] || []

    // 2) Append the new swap
    const newSwaps = [
      ...currentSwaps,
      {
        original: original_item,
        replacement: alternative_item,
        swapped_at: new Date().toISOString(),
      }
    ]

    const { error: updateErr } = await supabase
      .from('cart_analysys')
      .update({ applied_swaps: newSwaps })
      .eq('id', analysis_id)

    if (updateErr) throw updateErr

    // 3) Replace the item in the user’s cart table
    //    (Assuming your cart table is `cart_items` keyed by user_id & product_id)
    const { error: cartErr } = await supabase
      .from('cart_items')
      .update({
        product_id:   alternative_item.product_id,
        // …any other fields you store, e.g. name, price, image_url…
      })
      .eq('user_id', user_id)
      .eq('product_id', original_item.product_id)

    if (cartErr) throw cartErr

    return NextResponse.json({ success: true, applied_swaps: newSwaps })
  } catch (err: any) {
    console.error('🛑 apply_swap error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
