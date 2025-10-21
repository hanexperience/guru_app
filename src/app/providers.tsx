// src/app/providers.tsx

// 'use client' is optional if this is now a simple pass-through client component
// but keep it for now as a client boundary.
'use client'

import React from 'react'

// This component is now a temporary simple wrapper
export function PHProvider({ children }: { children: React.ReactNode }) {
    return (
        <React.Fragment>
            {/* PostHog logic removed */}
            {children}
        </React.Fragment>
    )
}