'use client';

import { useDeepLinkHandler } from '@/hooks/useDeepLinkHandler';

export default function AppInitializer({ children }: { children: React.ReactNode }) {
  // This hook will now listen for deep links as soon as the app loads.
  useDeepLinkHandler();

  return <>{children}</>;
}
