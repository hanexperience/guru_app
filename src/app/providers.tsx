// app/providers.tsx

'use client'

import React, { Suspense, useEffect } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import dynamic from 'next/dynamic'

// 1. Define the core logic component
// This component should accept 'children' as a prop
function PostHogCore({ children }: { children: React.ReactNode }) {
  // Use 'require' inside the component to prevent it from being hoisted
  // into the server-side bundle during the initial SSR scan.
  const posthog = require('posthog-js').default
  const { PostHogProvider } = require('posthog-js/react')

  if (typeof window !== 'undefined' && !posthog.__loaded) {
    posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY as string, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      capture_pageview: false, // Capture pageviews manually in the tracker
    })
  }

  // This component is essential for capturing pageviews in the App Router
  function PostHogPageviewTracker(): null {
    const pathname = usePathname()
    const searchParams = useSearchParams()

    useEffect(() => {
      // Check if posthog is loaded before trying to capture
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
  
  return (
    <PostHogProvider client={posthog}>
      <Suspense>
        <PostHogPageviewTracker />
      </Suspense>
      {/* 2. Pass the children prop through here */}
      {children} 
    </PostHogProvider>
  )
}

// 3. Dynamically import the core component with ssr: false
// The component returned by 'dynamic' must be the PostHogCore component itself.
// Since PostHogCore is defined *outside* the dynamic import, the build process
// will only fail if we import the incompatible posthog library outside of it.
// Here we're using a simple Promise.resolve wrapper.
const DynamicPostHogProvider = dynamic(
  () => Promise.resolve(PostHogCore),
  { ssr: false } // Crucial: Excludes PostHogCore and its dependencies from SSR
)


export function PHProvider({ children }: { children: React.ReactNode }) {
  return (
    // 4. Pass children to the DynamicPostHogProvider
    // The children will be correctly passed to PostHogCore via props.
    <DynamicPostHogProvider>
      {children}
    </DynamicPostHogProvider>
  )
}