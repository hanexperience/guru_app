'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [loginMethod, setLoginMethod] = useState<'password' | 'magic'>('password')

  // If user is already logged in, send them to dashboard
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace('/dashboard')
    })
  }, [router])

  const handleLogin = async () => {
    setMessage(null)
    setLoading(true)

    try {
      if (loginMethod === 'password') {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        })

        if (error) throw error

        router.replace('/dashboard') // redirect immediately
      } else {
        const { error } = await supabase.auth.signInWithOtp(
          { email },
          { redirectTo: `${window.location.origin}/auth/callback` }
        )

        if (error) throw error
        setMessage('Check your email for the magic link.')
      }
    } catch (err: any) {
      setMessage(err.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="p-8 bg-white rounded-xl shadow-md w-full max-w-md">
        <h2 className="text-2xl font-bold mb-4">Log In</h2>

        {/* Toggle login method */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setLoginMethod('password')}
            className={`px-4 py-2 rounded ${
              loginMethod === 'password' ? 'bg-blue-600 text-white' : 'bg-gray-200'
            }`}
          >
            Password Login
          </button>
          <button
            onClick={() => setLoginMethod('magic')}
            className={`px-4 py-2 rounded ${
              loginMethod === 'magic' ? 'bg-blue-600 text-white' : 'bg-gray-200'
            }`}
          >
            Magic Link
          </button>
        </div>

        <input
          type="email"
          placeholder="Email"
          className="w-full mb-3 p-2 border rounded"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        {loginMethod === 'password' && (
          <input
            type="password"
            placeholder="Password"
            className="w-full mb-3 p-2 border rounded"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}

        <button
          disabled={loading}
          onClick={handleLogin}
          className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          {loading ? 'Logging in…' : loginMethod === 'magic' ? 'Send Magic Link' : 'Log in'}
        </button>

        {message && (
          <p className="mt-4 text-center text-sm text-red-600">{message}</p>
        )}

        <p className="mt-6 text-center text-sm">
          Need an account?{' '}
          <a href="/auth/signup" className="text-blue-600 hover:underline">
            Sign up
          </a>
        </p>
      </div>
    </div>
  )
}
