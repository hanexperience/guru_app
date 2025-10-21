// src/app/providers.tsx
'use client'

import dynamic from 'next/dynamic';
import React from 'react';

// Use dynamic import to load the wrapper component
const PostHogWrapper = dynamic(() => import('./PostHogWrapper'), {
    ssr: false,
    loading: () => null,
});

export function PHProvider({ children }: { children: React.ReactNode }) {
    // PHProvider is now just a container for the dynamic component
    return <PostHogWrapper>{children}</PostHogWrapper>;
}