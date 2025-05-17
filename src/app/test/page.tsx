'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'  // or just use <button>

const API_URL = process.env.NEXT_PUBLIC_API_URL

export default function PredictionsPage() {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const runPredictions = async () => {
    setLoading(true)
    setMessage(null)
    try {
      const res = await fetch(`${API_URL}/predictions/run`, {
        method: 'POST',
        credentials: 'include',           // include your session cookie
        headers: { 'Content-Type': 'application/json' },
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Unknown error')
      setMessage(data.message)
    } catch (err: any) {
      setMessage(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 max-w-md mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Run Grocery Predictions</h1>
      <button
  onClick={runPredictions}
  disabled={loading}
  className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
>
  {loading ? 'Running…' : 'Run Predictions'}
</button>
      {message && (
        <div className="mt-4 p-3 bg-gray-100 rounded">
          {message}
        </div>
      )}
    </div>
  )
}
