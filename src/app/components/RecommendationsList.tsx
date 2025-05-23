// src/components/RecommendationsList.tsx
'use client'

import React from 'react'
import Image from 'next/image'

// 1) Add foundInDB flag here
export interface Alternative {
  product_id: string
  name: string
  reason: string
  price?: number
  unit_price?: number
  availability?: string
  image_url?: string
  vendor_product_code?: string
  foundInDB?: boolean      // ← new
}

export interface Recommendation {
  original_item: {
    product_id: string
    name: string
    quantity: number
    price: number
    image_url?: string
    vendor_product_code?: string
  }
  alternatives: Alternative[]
}

interface RecommendationsListProps {
  recommendations: Recommendation[]
  onAcceptSwap: (
    originalProductId: string,
    chosenAlternative: { vendor_product_code: string; price: number }
  ) => void
  onApplyAll: () => void
}

export default function RecommendationsList({
  recommendations,
  onAcceptSwap,
  onApplyAll,
}: RecommendationsListProps) {
  return (
    <div className="p-4 bg-white rounded-lg shadow">
      {/* Header with Apply All */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Recommendations</h3>
        <button
          onClick={onApplyAll}
          className="px-3 py-1 bg-indigo-600 text-white rounded hover:bg-indigo-700"
        >
          Apply All
        </button>
      </div>

      <div className="space-y-6">
        {recommendations.map((rec) => (
          <div
            key={rec.original_item.product_id}
            className="border rounded-lg p-4"
          >
            {/* Original Item */}
            <div className="flex items-center mb-3">
              {rec.original_item.image_url && (
                <div className="relative w-16 h-16 mr-3">
                  <Image
                    src={rec.original_item.image_url}
                    alt={rec.original_item.name}
                    fill
                    className="object-contain rounded"
                  />
                </div>
              )}
              <div>
                <p className="font-bold">{rec.original_item.name}</p>
                <p className="text-sm text-gray-500">
                  Qty: {rec.original_item.quantity} × $
                  {rec.original_item.price.toFixed(2)}
                </p>
              </div>
            </div>

            {/* Alternatives List */}
            <div className="space-y-2">
              {rec.alternatives.map((alt) => (
                <div
                  key={alt.product_id}
                  className="flex items-center justify-between p-2 bg-gray-50 rounded"
                >
                  <div className="flex items-center">
                    {alt.image_url && (
                      <div className="relative w-12 h-12 mr-3">
                        <Image
                          src={alt.image_url}
                          alt={alt.name}
                          fill
                          className="object-contain rounded"
                        />
                      </div>
                    )}
                    <div>
                      <p className="font-medium">{alt.name}</p>
                      <p className="text-sm text-gray-500">
                        ${alt.price?.toFixed(2)}{' '}
                        {alt.availability && `• ${alt.availability}`}
                      </p>
                      <p className="text-sm">{alt.reason}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end space-y-1">
                    {/* 2) Display DB vs AI badge */}
                    {alt.foundInDB ? (
                      <span className="text-xs px-1 py-0.5 bg-green-100 text-green-800 rounded">
                        DB
                      </span>
                    ) : (
                      <span className="text-xs px-1 py-0.5 bg-yellow-100 text-yellow-800 rounded">
                        AI
                      </span>
                    )}
                    <button
                      onClick={() =>
                        onAcceptSwap(rec.original_item.product_id, {
                          vendor_product_code: alt.vendor_product_code!,
                          price: alt.price!,
                        })
                      }
                      className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
                    >
                      Accept
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
