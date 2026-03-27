import type { ReactNode } from 'react';
import { AuthProvider } from './AuthContext';
import { CommunityProvider } from './CommunityContext';
import { MapProvider } from './MapContext';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <CommunityProvider>
        <MapProvider>{children}</MapProvider>
      </CommunityProvider>
    </AuthProvider>
  );
}

export { useAuth } from './AuthContext';
export { useCommunity } from './CommunityContext';
export { useMapState } from './MapContext';
