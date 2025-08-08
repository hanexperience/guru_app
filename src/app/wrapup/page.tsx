'use client'

import React, { useState, useEffect } from 'react'
import { Sun, Moon } from 'lucide-react'
import NavBar from '../components/Header'
import Sidebar from '../components/Sidebar'
import InvoiceUploader from '../components/invoices/InvoiceUploader'
import { supabase } from '@/lib/supabaseClient'
import useSupabaseSession from '@/lib/useSupabaseSession'
import GroceryWrapUp from '../components/GroceryWrapUp'


interface Invoice {
  id: number
  purchase_date: string
  source: string
  timestamp: string
  status: string
}

export default function InvoicesPage() {
  // ─── Auth Hook ───────────────────────────────
  const { session, userId, loading: authLoading } = useSupabaseSession('/auth/login')

  // ─── Local State Hooks (always in this order) ─
  const [theme, setTheme]     = useState<'light'|'dark'>('light')
  const [userName, setUserName] = useState<string>('')
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [dataLoading, setDataLoading] = useState<boolean>(true)
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);


  // ─── Theme Initialization ─────────────────────
  useEffect(() => {
    const saved = localStorage.getItem('theme') as 'light'|'dark'|null
    if (saved) setTheme(saved)
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('theme', theme)
  }, [theme])

  // ─── Data Fetch ───────────────────────────────
  useEffect(() => {
    if (!userId) return

    async function loadUserData() {
      // 1) sidebar name and subscription status
      const { data: u, error: userErr } = await supabase
        .from('users')
        .select('user_nickname, subscription_status, trial_ends_at')
        .eq('user_id', userId)
        .single()

      if (!userErr && u) {
        setUserName(u.user_nickname || '')
        setSubscriptionStatus(u.subscription_status);
        setTrialEndsAt(u.trial_ends_at);
      }

      // 2) invoices list
      const { data: invs, error: invErr } = await supabase
        .from('invoices')
        .select('id,purchase_date,source,timestamp,status')
        .eq('user_id', userId)
        .order('timestamp', { ascending: false })

      if (!invErr && invs) setInvoices(invs as Invoice[])
      setDataLoading(false)
    }

    loadUserData().catch(console.error)
  }, [userId])

  // ─── Callback ────────────────────────────────
  const handleUploadSuccess = () => {
    if (!userId) return
    setDataLoading(true)
    supabase
      .from('invoices')
      .select('id,purchase_date,source,timestamp,status')
      .eq('user_id', userId)
      .order('timestamp', { ascending: false })
      .then(({ data, error }) => {
        if (data) setInvoices(data as Invoice[])
        setDataLoading(false)
      })
  }

  // ─── Early Returns ────────────────────────────
  if (authLoading) {
    return null
  }
  
  // now session is guaranteed (or we've been redirected)
  // but data may still be loading
  if (dataLoading) {
    return (
      <div className={`relative min-h-screen overflow-hidden ${theme==='light' ? 'bg-white text-gray-900' : 'bg-gray-900 text-white'}`}>
        <NavBar 
          theme={theme} 
          toggleTheme={() => setTheme(t => t==='light'?'dark':'light')} 
          subscriptionStatus={subscriptionStatus}
          trialEndsAt={trialEndsAt}
        />
        <div className="flex h-screen pt-16">
          <Sidebar theme={theme} userName={userName} />
          <main className="flex-1 flex items-center justify-center">
            <div className="animate-spin h-12 w-12 rounded-full border-4 border-t-blue-500" />
          </main>
        </div>
      </div>
    )
  }

  // ─── Final Render ─────────────────────────────
  return (
    <div className={`relative min-h-screen overflow-hidden ${theme==='light' ? 'bg-white text-gray-900' : 'bg-gray-900 text-white'}`}>
      <NavBar 
        theme={theme} 
        toggleTheme={() => setTheme(t => t==='light'?'dark':'light')}
        subscriptionStatus={subscriptionStatus}
        trialEndsAt={trialEndsAt}
      />
      <div className="flex h-screen pt-16">
        <Sidebar theme={theme} userName={userName} />
        <main className="flex-1 overflow-y-auto p-6">
          {/* FIX: This wrapper div centers and constrains your content */}
          <div className="max-w-7xl mx-auto">
            <GroceryWrapUp />
          </div>
        </main>
      </div>
    </div>
  )
}