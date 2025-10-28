// This file must be a Client Component
'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect } from 'react'
import posthog from 'posthog-js'
import { PostHogProvider } from 'posthog-js/react'

// Check that PostHog is client-side
if (typeof window !== 'undefined') {
  posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST!,
    // Disable automatic pageview capture, as we'll handle it manually
    capture_pageview: false 
  })
}

/**
 * This component captures pageviews and sends them to PostHog.
 * It's necessary because Next.js App Router doesn't trigger a full
 * page reload on navigation, so we need to track it manually.
 */
function PostHogPageview(): null {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // Track pageviews
  useEffect(() => {
    if (pathname) {
      let url = window.origin + pathname
      if (searchParams && searchParams.toString()) {
        url += `?${searchParams.toString()}`
      }
      
      // Capture pageview event
      posthog.capture(
        '$pageview',
        {
          '$current_url': url,
        }
      )
    }
  }, [pathname, searchParams]) // Re-run effect when path or search params change

  return null
}


/**
 * This is the main provider component you'll wrap your app with.
 */
export function PHProvider({ children }: { children: React.ReactNode }) {
  return (
    <PostHogProvider client={posthog}>
      {/* PostHogPageview must be a child of PostHogProvider */}
      <PostHogPageview />
      {children}
    </PostHogProvider>
  )
}