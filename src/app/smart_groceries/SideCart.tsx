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


const allAxes = ['diet','budget','allergies','sustainability','protein','sugar'] as const
type Axis   = typeof allAxes[number]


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
  // 1) UI-state hooks (modal prompts, analysis state)
  const [promptConfig, setPromptConfig] = useState<{
    title: string
    message: React.ReactNode
    gradientClass?: string
    onConfirm: () => void
  } | null>(null)

  const [analysis, setAnalysis]             = useState<AnalyzeResponse | null>(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisError, setAnalysisError]     = useState<string | null>(null)

  
  // 2) Other state hooks
  const [selectedAxes, setSelectedAxes] = useState<Axis[]>([
    'diet','budget','allergies'
  ])
  const [appliedSwaps, setAppliedSwaps] = useState<
    { original: string; replacement: string; price: number }[]
  >([])

  // 3) Derive only the items with quantity > 0
  const cartEntries = Object.entries(selectedItems)
    .filter(([, { quantity }]) => quantity > 0)

  // 4) Helper: look up full item data (including vendor_product_ids)
  const getItemData = (id: number): GroceryItem | undefined => {
    // 4a) First try your master list
    const found = groceryItems.find(item => item.id === id)
    if (found) return found

    // 4b) Then fall back to any swapped‐in recommendations
    if (analysis) {
      for (const rec of analysis.recommendations) {
        const alt = rec.alternatives.find(a => Number(a.product_id) === id)
        if (alt) {
          return {
            id,
            item_name:             alt.name,
            price:                 String(alt.price),
            woolworths_product_id: alt.vendor_product_code,
            coles_product_id:      alt.vendor_product_code,
            category:              "Swapped",
            image_url:             alt.image_url,
          }
        }
      }
    }
    return undefined
  }

  // 5) Figure out which vendors are in the cart
  const hasWoolworths = cartEntries.some(([id]) => {
    const item = getItemData(+id)
    return Boolean(item?.woolworths_product_id)
  })
  const hasColes = cartEntries.some(([id]) => {
    const item = getItemData(+id)
    return Boolean(item?.coles_product_id)
  })

  // 6) Build only the tabs you actually need
  const vendorTabs: Vendor[] = []
  if (hasWoolworths && hasColes) vendorTabs.push('all')
  if (hasWoolworths)               vendorTabs.push('woolworths')
  if (hasColes)                    vendorTabs.push('coles')

  // 7) Filter cart entries & recommendations by vendor tab
  const filteredCartEntries = cartEntries.filter(([id]) => {
    const item = getItemData(+id)
    if (vendorFilter === 'all') return true
    if (vendorFilter === 'woolworths') return Boolean(item?.woolworths_product_id)
    return Boolean(item?.coles_product_id)
  })

  const filteredRecommendations = analysis?.recommendations.filter(rec => {
    const origItem = getItemData(Number(rec.original_item.product_id))
    if (vendorFilter === 'all') return true
    if (vendorFilter === 'woolworths') return Boolean(origItem?.woolworths_product_id)
    return Boolean(origItem?.coles_product_id)
  }) ?? []


  async function handleAnalyze() {
    setAnalysisLoading(true)
    setAnalysisError(null)
  
    try {
      // 1) Make sure user is logged in
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('You must be logged in to analyze your cart')
  
      // 2) Filter down to entries with quantity > 0
      const allCartEntries = Object.entries(selectedItems).filter(
        ([, sel]) => sel.quantity > 0
      )
  
      if (allCartEntries.length === 0) {
        throw new Error('Your cart is empty—add some items first!')
      }
  
      // 3) Build payload: use the vendor-specific SKU fields, not the internal `id`
      const payloadItems = allCartEntries
        .map(([id, sel]) => {
          const item = getItemData(+id)!
          let vendor: Vendor
          let sku: string
  
          if (item.woolworths_product_id) {
            vendor = 'woolworths'
            sku    = item.woolworths_product_id
          } else if (item.coles_product_id) {
            vendor = 'coles'
            sku    = item.coles_product_id
          } else {
            console.warn(
              `Skipping "${item.item_name}" (id ${item.id})—no vendor SKU available.`
            )
            return null
          }
  
          return {
            product_id: sku,
            vendor,
            name:       item.item_name || item.product_name || 'Unknown product',
            quantity:   sel.quantity,
            price:      sel.price,
          }
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
  
      if (payloadItems.length === 0) {
        throw new Error(
          'None of the items in your cart have a Coles or Woolworths SKU—add items from those stores to analyze.'
        )
      }
  
      console.log('🔍 [SideCart] payloadItems:', payloadItems)
  
      const res = await fetch('/analyzer/analyze_cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id, items: payloadItems, axes: selectedAxes }),
      });
      
      // Determine how to parse the response
      let result: any;
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        result = await res.json();
      } else {
        // non-JSON response (e.g. 504 HTML/text)
        const text = await res.text();
        console.error('Non-JSON response from analyze_cart:', text);
        throw new Error(text.trim().slice(0, 200));  // include up to first 200 chars
      }
      
      // Now handle HTTP errors as before
      if (!res.ok) {
        throw new Error(result.error || `HTTP ${res.status}`);
      }
  
      // 5) Persist the analysis _and_ the items array to Supabase
      const { data: analysisRow, error: insertError } = await supabase
        .from('cart_analyses')
        .insert({
          user_id:             user.id,
          items:               payloadItems,
          axes:                selectedAxes,
          alignment_breakdown: result.alignment_breakdown,
          recommendations:     result.recommendations,
          applied_swaps:       [], // start empty
        })
        .select('id')
        .single()
  
      if (insertError) throw insertError
  
      // 6) Keep the API response + the new Supabase ID in component state
      setAnalysis({
        ...result,
        analysisId: analysisRow.id,
      })
    } catch (e: any) {
      console.error(e)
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
      title: `Send to ${store.charAt(0).toUpperCase() + store.slice(1)}`,
      message: (
        <p>
          You're about to send <strong>{payload.length}</strong> items to{' '}
          {store.charAt(0).toUpperCase() + store.slice(1)}.<br />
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


  async function onAcceptSwap(
    originalVendorSku: string,
    replacementVendorSku: string,
    replacementPrice: number
  ) {
    if (!analysis) return
  
    // 1) Find the cart‐entry key whose item matches the original vendor SKU
    const origEntry = Object.entries(selectedItems).find(([key, sel]) => {
      const item = getItemData(Number(key))
      return (
        item != null &&
        (item.woolworths_product_id === originalVendorSku ||
         item.coles_product_id      === originalVendorSku)
      )
    })
    if (!origEntry) return
  
    const [origKeyStr, origSel] = origEntry
    const origKey   = Number(origKeyStr)
    const qtyToSwap = origSel.quantity
    const origPrice = origSel.price
  
    // 2) Remove the original
    onQuantityChange(origKey, -qtyToSwap, origPrice)
  
    // 3) Figure out which key to use for the replacement
    //    (maybe it’s already in selectedItems, else map via groceryItems or fallback to the SKU itself)
    let repKey: number
    const existingRep = Object.entries(selectedItems).find(([key]) => {
      const item = getItemData(Number(key))
      return (
        item != null &&
        (item.woolworths_product_id === replacementVendorSku ||
         item.coles_product_id      === replacementVendorSku)
      )
    })
    if (existingRep) {
      repKey = Number(existingRep[0])
    } else {
      // try finding in your master groceryItems list
      const found = groceryItems.find(item =>
        item.woolworths_product_id === replacementVendorSku ||
        item.coles_product_id      === replacementVendorSku
      )
      repKey = found ? found.id : Number(replacementVendorSku)
    }
  
    // 4) Add the replacement with the same quantity
    onQuantityChange(repKey, qtyToSwap, replacementPrice)
  
    // 5) Update & persist appliedSwaps exactly as before
    const newSwap = {
      original:    originalVendorSku,
      replacement: replacementVendorSku,
      price:       replacementPrice,
    }
    const updatedSwaps = [
      ...appliedSwaps.filter(s => s.original !== originalVendorSku),
      newSwap,
    ]
    setAppliedSwaps(updatedSwaps)
    const { error } = await supabase
      .from('cart_analyses')
      .update({ applied_swaps: updatedSwaps })
      .eq('id', analysis.analysisId)
    if (error) console.error('Failed to save swap:', error)
  }
  
  
  async function onApplyAll() {
    if (!analysis) return
  
    // 1) For each recommendation…
    for (const rec of analysis.recommendations) {
      // 2) Grab the currently selected alternative (index 0 by default)
      const alt = rec.alternatives[0]!
  
      // 3) Call your single-swap handler — this will
      //    • remove the old item,
      //    • add the new one with the correct quantity & price,
      //    • record that swap in appliedSwaps, and
      //    • immediately persist that one swap to Supabase
      await onAcceptSwap(
        rec.original_item.product_id,
        String(alt.product_id),
        alt.price!
      )
    }
  
    // 4) Now build & persist the full list of swaps in one shot
    const allSwaps = analysis.recommendations.map(rec => ({
      original:    rec.original_item.product_id,
      replacement: String(rec.alternatives[0]!.product_id),
      price:       rec.alternatives[0]!.price!,
    }))
  
    setAppliedSwaps(allSwaps)
  
    // 5) Update the Supabase row with the completed swaps array
    const { error } = await supabase
      .from('cart_analyses')
      .update({ applied_swaps: allSwaps })
      .eq('id', analysis.analysisId)
  
    if (error) console.error('Failed to save all swaps:', error)
  }
  
  
  function toggleAxis(axis: Axis) {
    setSelectedAxes((prev) =>
      prev.includes(axis)
        ? prev.filter((a) => a !== axis)
        : [...prev, axis]
    )
  }


const visibleEntries = cartEntries.filter(([id]) => {
  const item = getItemData(+id)
  if (!item) return false
  if (vendorFilter === 'all')         return true
  if (vendorFilter === 'woolworths')  return !!item.woolworths_product_id
  return !!item.coles_product_id
})

  // Calculate totals
  const cartTotal = visibleEntries.reduce((sum, [id, sel]) => {
    return sum + (sel.price * sel.quantity)
  }, 0)

  const itemCount = visibleEntries.reduce((sum, [, sel]) => sum + sel.quantity, 0)

  // Helper function to calculate potential savings
  const calculatePotentialSavings = (recommendations: any[]) => {
    return recommendations.reduce((savings, rec) => {
      const originalCost = rec.original_item.price * rec.original_item.quantity
      const bestAlternative = rec.alternatives[0]
      if (bestAlternative && bestAlternative.price < rec.original_item.price) {
        return savings + ((rec.original_item.price - bestAlternative.price) * rec.original_item.quantity)
      }
      return savings
    }, 0)
  }

  // Enhanced Recommendation Card Component
  const EnhancedRecommendationCard = ({ recommendation, index, onAcceptSwap }: {
    recommendation: any,
    index: number,
    onAcceptSwap: (originalId: string, replacement: any) => void
  }) => {
    const [selectedAlternative, setSelectedAlternative] = useState(0)
    const [isExpanded, setIsExpanded] = useState(false)
    
    const original = recommendation.original_item
    const alternatives = recommendation.alternatives
    const currentAlt = alternatives[selectedAlternative]
    
    const savings = original.price - currentAlt.price
    const savingsPercent = ((savings / original.price) * 100).toFixed(1)
    
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.1 }}
        className="bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-all duration-200"
      >
        {/* Original Item Header */}
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900 text-sm mb-1">{original.name}</h4>
              <p className="text-gray-500 text-xs">Current: ${original.price.toFixed(2)} × {original.quantity}</p>
            </div>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="ml-2 p-1 rounded-full hover:bg-gray-100 transition-colors"
            >
              <svg 
                className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>
        </div>

        {/* Best Alternative Preview */}
        <div className="p-4">
          <div className="flex items-start space-x-3">
            {/* Alternative Image */}
            <div className="relative w-16 h-16 flex-shrink-0">
              <Image
                src={currentAlt.image_url || '/api/placeholder/200/200'}
                alt={currentAlt.name}
                fill
                className="object-contain rounded-lg"
              />
            </div>

            {/* Alternative Info */}
            <div className="flex-1 min-w-0">
              <h5 className="font-medium text-gray-900 text-sm mb-1 line-clamp-2">
                {currentAlt.name}
              </h5>
              <p className="text-xs text-gray-600 mb-2 line-clamp-2">
                {currentAlt.reason}
              </p>
              
              {/* Price Comparison */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-semibold text-gray-900">
                    ${currentAlt.price.toFixed(2)}
                  </span>
                  {savings > 0 && (
                    <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded-full text-xs font-medium">
                      Save ${savings.toFixed(2)} ({savingsPercent}%)
                    </span>
                  )}
                  {savings < 0 && (
                    <span className="bg-orange-100 text-orange-800 px-2 py-0.5 rounded-full text-xs font-medium">
                      +${Math.abs(savings).toFixed(2)} premium
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Alternative Selector */}
          {alternatives.length > 1 && (
            <div className="mt-3 pt-3 border-t border-gray-100">
              <div className="flex space-x-1 overflow-x-auto pb-2">
                {alternatives.map((alt, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedAlternative(idx)}
                    className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      selectedAlternative === idx
                        ? 'bg-indigo-100 text-indigo-700 border border-indigo-200'
                        : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    Option {idx + 1} • ${alt.price.toFixed(2)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Action Button */}
          <div className="mt-4 flex space-x-2">
          <button
            onClick={() =>
              onAcceptSwap(
                // originalId:
                String(original.product_id),
                // replacementId & price:
                String(currentAlt.product_id),
                currentAlt.price!
              )
            }

            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center space-x-1"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
            <span>Swap Item</span>
          </button>

            
            {isExpanded && (
              <button
                onClick={() => setIsExpanded(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                Collapse
              </button>
            )}
          </div>
        </div>

        {/* Expanded Details */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="border-t border-gray-100 overflow-hidden"
            >
              <div className="p-4 bg-gray-50">
                <h6 className="font-medium text-gray-900 text-sm mb-3">All Alternatives</h6>
                <div className="space-y-3">
                  {alternatives.map((alt, idx) => (
                    <div 
                      key={idx}
                      className={`p-3 rounded-lg border transition-colors cursor-pointer ${
                        selectedAlternative === idx 
                          ? 'border-indigo-200 bg-indigo-50' 
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                      onClick={() => setSelectedAlternative(idx)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <p className="font-medium text-sm text-gray-900">{alt.name}</p>
                          <p className="text-xs text-gray-600 mt-1">{alt.reason}</p>
                          {alt.availability && (
                            <p className="text-xs text-green-600 mt-1">✓ {alt.availability}</p>
                          )}
                        </div>
                        <div className="text-right ml-4">
                          <p className="font-semibold text-sm">${alt.price.toFixed(2)}</p>
                          {original.price - alt.price > 0 ? (
                            <p className="text-xs text-green-600">
                              Save ${(original.price - alt.price).toFixed(2)}
                            </p>
                          ) : (
                            <p className="text-xs text-orange-600">
                              +${(alt.price - original.price).toFixed(2)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    )
  }

  // Don't render anything if closed
  if (!isOpen) return null

  // Enhanced Product Card Component
  const ProductCard = ({ id, sel }: { id: string, sel: any }) => {
    const numericId = Number(id)
    const item = getItemData(numericId)
    if (!item) return null

    const imageUrl =
      item.image_url ||
      (item.woolworths_product_id
        ? `https://assets.woolworths.com.au/images/1005/${item.woolworths_product_id}.jpg`
        : '/api/placeholder/200/200')
    const lineTotal = (sel.price * sel.quantity).toFixed(2)

    const displayName =
      item.item_name
      || (item as any).product_name
      || (item as any).name
      || 'Unnamed product'

    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 p-4"
      >
        <div className="flex items-start space-x-4">
          {/* Product Image */}
          <div className="relative w-20 h-20 flex-shrink-0">
            <Image
              src={imageUrl}
              alt={displayName}
              fill
              className="object-contain rounded-lg"
            />
          </div>

          {/* Product Info */}
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-gray-900 text-sm leading-tight mb-1 line-clamp-2">
              {displayName}
            </h4>
            <p className="text-sm text-gray-500 mb-3">
              ${(sel.price ?? 0).toFixed(2)} each
            </p>

            {/* Quantity Controls */}
            <div className="flex items-center justify-between">
              <div className="flex items-center bg-gray-50 rounded-lg">
                <button
                  onClick={() => onQuantityChange(numericId, -1, sel.price)}
                  className="p-2 hover:bg-gray-200 rounded-l-lg transition-colors disabled:opacity-50"
                  disabled={sel.quantity <= 0}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 12H6" />
                  </svg>
                </button>
                <span className="px-4 py-2 text-sm font-medium min-w-[3rem] text-center">
                  {sel.quantity}
                </span>
                <button
                  onClick={() => onQuantityChange(numericId, 1, sel.price)}
                  className="p-2 hover:bg-gray-200 rounded-r-lg transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </button>
              </div>

              {/* Line Total */}
              <div className="text-right">
                <p className="font-semibold text-gray-900">${lineTotal}</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    )
  }

  // Enhanced Axis Selector
  const AxisSelector = () => (
    <div className="p-4 bg-gray-50 border-t">
      <h4 className="text-sm font-semibold text-gray-700 mb-3">Analysis Focus</h4>
      <div className="flex flex-wrap gap-2">
        {allAxes.map((axis) => {
          const active = selectedAxes.includes(axis)
          const axisLabels = {
            diet: '🥗 Diet',
            budget: '💰 Budget',
            allergies: '⚠️ Allergies',
            sustainability: '🌱 Sustainability',
            protein: '💪 Protein',
            sugar: '🍯 Sugar'
          }
          
          return (
            <button
              key={axis}
              onClick={() => toggleAxis(axis)}
              className={`
                px-3 py-2 rounded-full text-xs font-medium transition-all duration-200
                ${active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'}
              `}
            >
              {axisLabels[axis] || axis.charAt(0).toUpperCase() + axis.slice(1)}
            </button>
          )
        })}
      </div>
    </div>
  )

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
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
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
            {/* Recommendations Panel (expanded when active) */}
            {analysis && (
              <motion.div
                className={`bg-white shadow-2xl overflow-hidden border-l border-gray-200 ${
                  analysis.recommendations.length > 3 ? 'w-[32rem]' : 'w-96'
                }`}
                initial={{ x: '100%', opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: '100%', opacity: 0 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 300, damping: 30 }}
              >
                {/* Recommendations Header - Fixed */}
                <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-4 flex-shrink-0">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold">Smart Recommendations</h3>
                      <p className="text-indigo-100 text-sm">
                        {analysis.overall_alignment}% alignment • {analysis.recommendations.length} suggestions
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="bg-white/20 rounded-full px-3 py-1">
                        <span className="text-sm font-medium">{analysis.recommendations.length}</span>
                      </div>
                      <div className="bg-white/20 rounded-full p-2">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Scrollable Content Area */}
                <div className="flex-1 overflow-hidden flex flex-col h-[calc(100vh-8rem)]">
                  {/* Quick Actions Bar */}
                  <div className="p-4 bg-gray-50 border-b flex-shrink-0">
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-gray-600">
                        <span className="font-medium">{analysis.recommendations.length}</span> recommendations found
                      </div>
                      <button
                        onClick={onApplyAll}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center space-x-1"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span>Apply All</span>
                      </button>
                    </div>
                  </div>

                {/* Enhanced Scrollable Recommendations */}
                    {/* Enhanced Scrollable Recommendations */}
                    <div className="flex-1 overflow-y-auto">
                      <div className="p-4 space-y-4">
                        {filteredRecommendations.map((rec, index) => (
                          <EnhancedRecommendationCard
                            key={`${rec.original_item.product_id}-${index}`}
                            recommendation={rec}
                            index={index}
                            onAcceptSwap={onAcceptSwap}
                          />
                        ))}
                      </div>
                    </div>


                  {/* Fixed Bottom Summary */}
                  <div className="bg-white border-t p-4 flex-shrink-0">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">
                        Potential savings: <span className="font-semibold text-green-600">
                          ${calculatePotentialSavings(analysis.recommendations).toFixed(2)}
                        </span>
                      </span>
                      <span className="text-gray-600">
                        {appliedSwaps.length} of {analysis.recommendations.length} applied
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Main Cart Panel */}
            <motion.div
              className="w-96 bg-white shadow-2xl flex flex-col overflow-hidden"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ delay: analysis ? 0.2 : 0, type: 'spring', stiffness: 300, damping: 30 }}
            >
              {/* Enhanced Header */}
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold">Your Cart</h3>
                    <p className="text-blue-100 text-sm">
                      {itemCount} items • ${cartTotal.toFixed(2)} total
                    </p>
                  </div>
                  <button 
                    onClick={onClose} 
                    className="bg-white/20 hover:bg-white/30 rounded-full p-2 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
                {/* Enhanced Vendor Tabs */}
                <div className="p-4 bg-gray-50 border-b">
                  <div className="flex bg-white rounded-lg p-1 shadow-sm">
                    {vendorTabs.map(v => (
                      <button
                        key={v}
                        onClick={() => setVendorFilter(v)}
                        className={`
                          flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200
                          ${vendorFilter === v
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                          }
                        `}
                      >
                        {v === 'all'
                          ? 'All'
                          : v.charAt(0).toUpperCase() + v.slice(1)
                        }
                      </button>
                    ))}
                  </div>
                </div>



              {/* Enhanced Items List */}
              <div className="flex-1 overflow-y-auto">
                {visibleEntries.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                    <svg className="w-16 h-16 mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                    </svg>
                    <p className="text-lg font-medium">No items in this view</p>
                    <p className="text-sm">Add some products to get started</p>
                  </div>
                ) : (
                  <div className="p-4 space-y-3">
                  <AnimatePresence>
                    {filteredCartEntries.map(([id, sel], idx) => (
                      <ProductCard key={`${id}-${idx}`} id={id} sel={sel} />
                    ))}
                  </AnimatePresence>

                  </div>
                )}
              </div>

              {/* Axis Selector */}
              <AxisSelector />

              {/* Enhanced Analyze Button */}
              <div className="p-4 border-t bg-white">
                <motion.button
                  onClick={handleAnalyze}
                  disabled={visibleEntries.length === 0 || analysisLoading}
                  className={`w-full flex items-center justify-center space-x-2 px-4 py-3 rounded-xl font-semibold transition-all duration-200 ${
                    visibleEntries.length === 0 || analysisLoading
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl'
                  }`}
                  whileTap={{ scale: 0.95 }}
                >
                  {analysisLoading ? (
                    <>
                      <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Analyzing Cart...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                      </svg>
                      <span>Get Smart Recommendations</span>
                    </>
                  )}
                </motion.button>

                {analysisError && (
                  <p className="text-red-500 text-sm mt-2 text-center">{analysisError}</p>
                )}
              </div>

              {/* Enhanced Footer */}
              <div className="p-4 border-t bg-gray-50 flex items-center justify-between">
                <button
                  onClick={onClearAll}
                  className="flex items-center space-x-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  <span>Clear</span>
                </button>

                {vendorFilter === 'all' ? (
                  <button
                    onClick={handleSendBoth}
                    className="flex items-center space-x-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white px-4 py-2 rounded-lg font-medium transition-all"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                    <span>Send to Both</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleSend(vendorFilter)}
                    className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                    <span>Send to {vendorFilter.charAt(0).toUpperCase() + vendorFilter.slice(1)}</span>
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