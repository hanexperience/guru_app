// src/app/PostHogWrapper.tsx
'use client';

import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useEffect } from 'react'
import React from 'react'


function PostHogPageviewTracker(): null {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    if (pathname && posthog.__loaded) {
      const posthog = require('posthog-js');
      let url = window.origin + pathname
      if (searchParams && searchParams.toString()) {
        url = url + `?${searchParams.toString()}`
      }
      posthog.capture('$pageview', { '$current_url': url })
    }
  }, [pathname, searchParams])

  return null
}

export default function PostHogWrapper({ children }: { children: React.ReactNode }): React.ReactElement | null {
    // Dynamically import posthog-js and its provider on the client side.
    const posthog = require('posthog-js');
    const { PostHogProvider } = require('posthog-js/react');

    if (typeof window !== 'undefined' && !posthog.__loaded) {
      posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY as string, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
        capture_pageview: false
      })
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