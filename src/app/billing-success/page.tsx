// app/billing-success/page.tsx
'use client'

// ─── Prevent Next.js from static prerendering this route ───────────────────────
export const dynamic = 'force-dynamic';

import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function BillingSuccessPage() {
  const params = useSearchParams()
  const sessionId = params.get('session_id')
  const [status, setStatus] = useState<'loading'|'success'|'error'>('loading')

  useEffect(() => {
    if (!sessionId) return setStatus('error')
    // You could fetch session details here if you like
    setStatus('success')
  }, [sessionId])

  if (status === 'loading') return <p>Finishing up…</p>
  if (status === 'error')   return <p>Something went wrong.</p>
  
  return (
    <div className="py-10 text-center">
      <h1 className="text-2xl font-bold">Thank you!</h1>
      <p>Your trial has started—check your email for details.</p>
    </div>
  )
}
