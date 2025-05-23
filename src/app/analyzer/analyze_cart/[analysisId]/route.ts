// src/app/analyzer/cart_analyses/[analysisId]/route.ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { supabase } from '@/lib/supabaseClient'

export async function PATCH(
  request: NextRequest,
  { params }: { params: { analysisId: string } }
) {
  // — await the dynamic API before using it —
  const { analysisId } = await params
  const id = Number(analysisId)

  const { applied_swaps } = await request.json()
  const { error } = await supabase
    .from('cart_analyses')
    .update({ applied_swaps })
    .eq('id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}
