// src/app/providers.tsx (Simplified - using standard imports now)
'use client'

import posthog from 'posthog-js'
import { PostHogProvider } from 'posthog-js/react'
import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useEffect } from 'react'
import React from 'react'

if (typeof window !== 'undefined' && !posthog.__loaded) {
  posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY as string, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    capture_pageview: false // We'll capture pageviews manually
  })
}

function PostHogPageviewTracker(): null {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    if (pathname && posthog.__loaded) {
      let url = window.origin + pathname
      if (searchParams && searchParams.toString()) {
        url = url + `?${searchParams.toString()}`
      }
      posthog.capture(
        '$pageview',
        {
          '$current_url': url,
        }
      )
    }
  }, [pathname, searchParams])

  return null
}

// Rename this export to just 'PostHogWrapper' or similar, as we will dynamically 
// import it in ClientLayout.tsx, or keep the name but ensure it's a default export 
// for cleaner dynamic import syntax. Let's keep it named for clarity.

export function PHProvider({ children }: { children: React.ReactNode }) {
  return (
    <PostHogProvider client={posthog}>
      <Suspense>
        <PostHogPageviewTracker />
      </Suspense>
      {children}
    </PostHogProvider>
  )
}