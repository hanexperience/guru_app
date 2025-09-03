'use client';

import { useDeepLinkHandler } from '@/hooks/useDeepLinkHandler';
import React from 'react';

// This is a simple client component whose only job is to activate the deep link hook.
export default function AppInitializer({ children }: { children: React.ReactNode }) {
  console.log('DEBUG: AppInitializer component is rendering. This should ONLY appear on the mobile app.');
  useDeepLinkHandler();
  return <>{children}</>;
}

