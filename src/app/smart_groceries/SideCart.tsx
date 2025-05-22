'use client'
import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
import { GroceryItem } from './page'
import type { Vendor } from './types'
import ActionPrompt from '../components/invoices/ActionPrompt'
import { supabase } from '@/lib/supabaseClient'
import RecommendationsList from '../components/RecommendationsList'
import type { SideCartProps } from './types'

// --- Types for Analysis Response ---------------------
interface AnalyzeResponse {
  overall_alignment: number
  alignment_breakdown: Record<string, number>
  recommendations: {
    original_item: { product_id: string; name: string; quantity: number; price: number }
    alternatives: Array<{
      product_id: string
      name: string
      reason: string
      price: number
      vendor_product_code?: string
      image_url?: string
      availability?: string
    }>
  }[]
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
  // — State
  const [promptConfig, setPromptConfig] = useState<{
    title: string
    message: React.ReactNode
    gradientClass?: string
    onConfirm: () => void
  } | null>(null)

  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState<string | null>(null)

  // — Handlers
  async function handleAnalyze() {
    setAnalysisLoading(true)
    setAnalysisError(null)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('You must be logged in to analyze your cart')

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

  const handleSendBoth = () => {
    handleSend('woolworths')
    handleSend('coles')
  }


  function onAcceptSwap(
    originalProductId: string,
    { vendor_product_code, price }: { vendor_product_code: string; price: number }
  ) {
    // TODO: implement cart update logic, e.g. onQuantityChange(...)
  }

  function onApplyAll() {
    analysis?.recommendations.forEach(rec => {
      const firstAlt = rec.alternatives[0]
      if (firstAlt.vendor_product_code && firstAlt.price != null) {
        onAcceptSwap(rec.original_item.product_id, {
          vendor_product_code: firstAlt.vendor_product_code,
          price: firstAlt.price,
        })
      }
    })
  }

  // — Derive visibleEntries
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

  // Don’t render anything if closed
  if (!isOpen) return null

  // — The single return for your component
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
          {/* Dark backdrop */}
          <motion.div
            className="fixed inset-0 bg-black/40 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Container */}
          <motion.div
            className="fixed top-0 right-0 bottom-0 flex z-50"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            {/* Recommendations (2/3) */}
            {analysis && (
              <motion.div
              className="w-96 bg-white shadow-lg overflow-y-auto"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 300, damping: 30 }}
            >
                <RecommendationsList
                  recommendations={analysis.recommendations}
                  onAcceptSwap={onAcceptSwap}
                  onApplyAll={onApplyAll}
                />
              </motion.div>
            )}

            {/* Cart (1/3) */}
            <motion.div
              className="w-80 bg-white shadow-lg flex flex-col"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ delay: analysis ? 0.2 : 0, type: 'spring', stiffness: 300, damping: 30 }}
            >
              {/* Header */}
              <div className="p-4 border-b flex items-center justify-between">
                <h3 className="text-xl font-bold">Your Cart</h3>
                <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                  ✕
                </button>
              </div>

              {/* Vendor Tabs */}
              <div className="flex p-4 space-x-2 border-b">
                {(['all', 'woolworths', 'coles'] as Vendor[]).map((v) => (
                  <button
                    key={v}
                    onClick={() => setVendorFilter(v)}
                    className={`px-3 py-1 rounded ${
                      vendorFilter === v
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {v === 'all' ? 'All Products' : v.charAt(0).toUpperCase() + v.slice(1)}
                  </button>
                ))}
              </div>

              {/* Items List */}
              <div className="flex-1 overflow-y-auto p-4">
                {visibleEntries.length === 0 ? (
                  <p className="text-gray-500">No items in this view.</p>
                ) : (
                  <ul className="space-y-4">
                    {visibleEntries.map(([id, sel]) => {
                      const numericId = Number(id)
                      const item = getItemData(numericId)!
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
                                onClick={() => onQuantityChange(numericId, -1, sel.price)}
                                className="px-2 py-1 bg-gray-200 text-sm mr-2"
                                disabled={sel.quantity <= 0}
                              >
                                -
                              </button>
                              <span className="w-8 text-center">{sel.quantity}</span>
                              <button
                                onClick={() => onQuantityChange(numericId, 1, sel.price)}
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

              {/* Analyze Button */}
              <div className="p-4 border-t">
                <button
                  onClick={handleAnalyze}
                  disabled={visibleEntries.length === 0 || analysisLoading}
                  className={`w-full ${
                    visibleEntries.length === 0 || analysisLoading
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  } text-white px-4 py-2 rounded`}
                >
                  {analysisLoading ? 'Analyzing…' : 'Analyze Cart'}
                </button>
              </div>

              {/* Footer */}
              <div className="p-4 border-t flex items-center justify-between">
                <button
                  onClick={onClearAll}
                  className="bg-red-500 text-white px-4 py-2 rounded"
                >
                  Clear List
                </button>
                {vendorFilter === 'all' ? (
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
                    Send to {vendorFilter.charAt(0).toUpperCase() + vendorFilter.slice(1)}
                  </button>
                )}
              </div>
            </motion.div>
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
