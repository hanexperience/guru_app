// src/app/providers.tsx
'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useEffect } from 'react'
import React from 'react'

// NO TOP-LEVEL IMPORT OF 'posthog-js' HERE!

// PostHog will be required inside this component's scope.
// This is the file exported and dynamically imported in ClientLayout.
export function PHProvider({ children }: { children: React.ReactNode }) {
    // This is the ONLY place 'posthog-js' should be loaded in this file.
    const posthog = require('posthog-js').default
    const { PostHogProvider } = require('posthog-js/react')

    if (typeof window !== 'undefined' && !posthog.__loaded) {
      posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY as string, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
        capture_pageview: false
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
          posthog.capture('$pageview', { '$current_url': url })
        }
      }, [pathname, searchParams])

      return null
    }

    return (
      <PostHogProvider client={posthog}>
        <Suspense>
          <PostHogPageviewTracker />
        </Suspense>
        {children}
      </PostHogProvider>
    )
}