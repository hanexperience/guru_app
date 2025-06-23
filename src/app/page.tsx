'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function HomePage() {
  const router = useRouter()

  useEffect(() => {
    // --- CHANGE THIS TO YOUR DESIRED PAGE ---
    // For example, to go straight to the dashboard:
    router.replace('/smart_groceries')

    // Or to go to another page like smart groceries:
    // router.replace('/smart_groceries')
    
  }, [router])

  // You can return a simple loader while the redirect happens
  return (
    <div className="flex h-screen w-full items-center justify-center">
      <p>Redirecting...</p>
    </div>
  )
}