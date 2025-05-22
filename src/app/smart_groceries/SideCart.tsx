'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
import { GroceryItem } from './page'
import type { Vendor } from './types'
import ActionPrompt from '../components/invoices/ActionPrompt'
import { supabase } from '@/lib/supabaseClient'

// --- Types for Analysis Response ---------------------
interface AnalyzeResponse {
  overall_alignment: number
  alignment_breakdown: Record<string, number>
  recommendations: {
    original_item: { product_id: string; name: string; quantity: number; price: number }
    alternatives: { product_id: string; name: string; reason: string; price: number }[]
  }[]
}

interface SideCartProps {
  isOpen: boolean
  onClose: () => void
  selectedItems: Record<number, { quantity: number; price: number }>
  groceryItems: GroceryItem[]
  onQuantityChange: (id: number, change: number, price: number) => void
  onClearAll: () => void
  vendorFilter: Vendor
  setVendorFilter: (v: Vendor) => void
  sendToStore: (
    store: Exclude<Vendor, 'all'>,
    items: { vendor_product_code: string; quantity: number }[]
  ) => void
}

export default function SideCart({
  isOpen,
  onClose,
  selectedItems,
  groceryItems,
  onQuantityChange,
  onClearAll,
  vendorFilter,
  setVendorFilter,
  sendToStore,
}: SideCartProps) {
  const [promptConfig, setPromptConfig] = useState<{
    title: string
    message: React.ReactNode
    gradientClass?: string
    onConfirm: () => void
  } | null>(null)

  // Analysis states
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState<string | null>(null)

  useEffect(() => {
    console.group('🔍 SideCart Debug')
    console.log('vendorFilter:', vendorFilter)
    console.log('selectedItems:', selectedItems)
    console.log('groceryItems (all):', groceryItems)
    console.groupEnd()
  }, [vendorFilter, selectedItems, groceryItems])

  if (!isOpen) return null

  const cartEntries = Object.entries(selectedItems).filter(
    ([, { quantity }]) => quantity > 0
  )

  const getItemData = (id: number) =>
    groceryItems.find(item => item.id === id)

  const visibleEntries = cartEntries.filter(([id]) => {
    const item = getItemData(+id)
    if (!item) return false
    if (vendorFilter === 'all') return true
    if (vendorFilter === 'woolworths') return !!item.woolworths_product_id
    return !!item.coles_product_id
  })

  // Handler to analyze cart
  async function handleAnalyze() {
    setAnalysisLoading(true)
    setAnalysisError(null)
    try {
      // get authenticated user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('You must be logged in to analyze your cart')

      // build payload for API
      const payloadItems = visibleEntries.map(([id, sel]) => {
        const item = getItemData(+id)!
        return {
          product_id: String(item.id),
          name: item.item_name,
          quantity: sel.quantity,
          price: sel.price,
        }
      })

      const res = await fetch('/analyzer/analyze_cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id, items: payloadItems }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Analysis failed')
      setAnalysis(data)
    } catch (e: any) {
      setAnalysisError(e.message)
    } finally {
      setAnalysisLoading(false)
    }
  }

  // Handlers to show prompt then send
  const handleSend = (store: Exclude<Vendor, 'all'>) => {
    const payload = visibleEntries
      .map(([id, sel]) => {
        const item = getItemData(+id)!
        const code =
          store === 'woolworths'
            ? item.woolworths_product_id
            : item.coles_product_id
        return { vendor_product_code: code, quantity: sel.quantity }
      })
      .filter(p => !!p.vendor_product_code)

    setPromptConfig({
      title: `Send to ${capitalize(store)}`,
      message: (
        <p>
          You’re about to send <strong>{payload.length}</strong> items to{' '}
          {capitalize(store)}.<br />
          This will open your extension; feel free to come back later.
        </p>
      ),
      gradientClass:
        store === 'woolworths'
          ? 'bg-gradient-to-br from-green-400 to-emerald-600'
          : 'bg-gradient-to-br from-red-400 to-pink-600',
      onConfirm: () => {
        setPromptConfig(null)
        sendToStore(store, payload)
      },
    })
  }

  const handleSendBoth = () => {
    handleSend('woolworths')
    handleSend('coles')
  }

  return (
    <AnimatePresence initial={false} exitBeforeEnter>
      {promptConfig && (
        <ActionPrompt
          title={promptConfig.title}
          message={promptConfig.message}
          gradientClass={promptConfig.gradientClass}
          onConfirm={promptConfig.onConfirm}
          onCancel={() => setPromptConfig(null)}
        />
      )}
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            className="fixed inset-0 bg-black/40 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Side panel */}
          <motion.div
            className="fixed top-0 right-0 bottom-0 w-full max-w-sm bg-white z-50 shadow-lg flex flex-col"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            {/* Header */}
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold">Your Cart</h3>
              <button
                onClick={onClose}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            {/* Vendor Tabs */}
            <div className="flex p-4 space-x-2 border-b">
              {(['all', 'woolworths', 'coles'] as Vendor[]).map(v => (
                <button
                  key={v}
                  onClick={() => setVendorFilter(v)}
                  className={`px-3 py-1 rounded ${
                    vendorFilter === v
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {v === 'all' ? 'All Products' : capitalize(v)}
                </button>
              ))}
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto p-4">
              {visibleEntries.length === 0 ? (
                <p className="text-gray-500">No items in this view.</p>
              ) : (
                <ul className="space-y-4">
                  {visibleEntries.map(([id, sel]) => {
                    const numericId = Number(id)
                    const item = getItemData(numericId)
                    if (!item) return null
                    const imageUrl =
                      item.image_url ||
                      (item.woolworths_product_id
                        ? `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg`
                        : '/api/placeholder/200/200')
                    const lineTotal = (sel.price * sel.quantity).toFixed(2)

                    return (
                      <li key={id} className="flex items-center">
                        <div className="relative w-16 h-16 mr-4">
                          <Image
                            src={imageUrl}
                            alt={item.item_name}
                            fill
                            className="object-contain"
                          />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold">{item.item_name}</p>
                          <p className="text-sm text-gray-500">
                            ${(sel.price ?? 0).toFixed(2)} each
                          </p>
                          <div className="flex items-center mt-2">
                            <button
                              onClick={() =>
                                onQuantityChange(numericId, -1, sel.price)
                              }
                              className="px-2 py-1 bg-gray-200 text-sm mr-2"
                              disabled={sel.quantity <= 0}
                            >
                              -
                            </button>

                            <span className="w-8 text-center">{sel.quantity}</span>
                            <button
                              onClick={() =>
                                onQuantityChange(numericId, 1, sel.price)
                              }
                              className="px-2 py-1 bg-gray-200 text-sm ml-2"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <div className="ml-4 text-right">
                          <p className="font-semibold">${lineTotal}</p>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

                        
            {/* ← INSERT ANALYZE BUTTON HERE → */}
            <div className="p-4 border-t">
              <button
                onClick={handleAnalyze}
                disabled={visibleEntries.length === 0 || analysisLoading}
                className={`
                  w-full
                  ${visibleEntries.length === 0 || analysisLoading
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-indigo-600 hover:bg-indigo-700'}
                  text-white px-4 py-2 rounded
                `}
              >
                {analysisLoading ? 'Analyzing…' : 'Analyze Cart'}
              </button>
            </div>

                {/* Analysis Results */}
                {analysis && !analysisLoading && (
                  <div className="p-4 border-t space-y-4 bg-gray-50">
                    <h4 className="text-lg font-semibold">Cart Analysis</h4>

                    {/* Overall score */}
                    <p className="font-bold">
                      Overall Alignment: {analysis.overall_alignment}%
                    </p>

                    {/* Per-axis bars */}
                    <div className="flex space-x-4">
                      {Object.entries(analysis.alignment_breakdown).map(
                        ([axis, score]) => (
                          <div key={axis} className="flex-1">
                            <p className="text-sm capitalize mb-1">{axis}</p>
                            <div className="h-2 bg-gray-200 rounded overflow-hidden">
                              <div
                                className="h-full bg-indigo-600"
                                style={{ width: `${score}%` }}
                              />
                            </div>
                          </div>
                        )
                      )}
                    </div>

                    {/* Recommendations */}
                    <div className="space-y-2">
                      {analysis.recommendations.map((rec, idx) => (
                        <div
                          key={idx}
                          className="border rounded p-2 bg-white shadow-sm"
                        >
                          <p className="font-semibold">
                            {rec.original_item.name} &mdash; Qty:{" "}
                            {rec.original_item.quantity}
                          </p>
                          <ul className="list-disc pl-5 mt-2 space-y-1 text-sm">
                            {rec.alternatives.map((alt, aidx) => (
                              <li key={aidx}>
                                <span className="font-medium">{alt.name}</span>{" "}
                                (${alt.price.toFixed(2)}): {alt.reason}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {analysisError && (
                  <div className="p-4 border-t text-red-500">
                    Error: {analysisError}
                  </div>
                )}

                {/* Footer */}
                <div className="p-4 border-t flex items-center justify-between">
                  <button
                    onClick={onClearAll}
                    className="bg-red-500 text-white px-4 py-2 rounded"
                  >
                    Clear List
                  </button>

                  {vendorFilter === "all" ? (
                    <button
                      onClick={handleSendBoth}
                      className="bg-green-600 text-white px-4 py-2 rounded"
                    >
                      Send to Both
                    </button>
                  ) : (
                    <button
                      onClick={() => handleSend(vendorFilter)}
                      className="bg-blue-600 text-white px-4 py-2 rounded"
                    >
                      Send to{" "}
                      {vendorFilter.charAt(0).toUpperCase() +
                        vendorFilter.slice(1)}
                    </button>
                  )}
                </div>

          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

// helper
function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
