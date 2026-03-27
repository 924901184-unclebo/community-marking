import { useCallback } from 'react';
import { api } from '@/utils/api';

interface POIResult {
  name: string;
  address: string;
  location: [number, number];
  id: string;
}

interface UsePOISearchOptions {
  map: React.RefObject<AMap.Map | null>;
}

export function usePOISearch({ map }: UsePOISearchOptions) {
  const search = useCallback(
    async (keyword: string): Promise<POIResult[]> => {
      if (!keyword.trim()) return [];

      try {
        const results = await api.get<POIResult[]>(
          `/api/poi/autocomplete?keyword=${encodeURIComponent(keyword)}&city=广州`
        );
        return results;
      } catch (err) {
        console.error('POI search error:', err);
        return [];
      }
    },
    []
  );

  const flyTo = useCallback(
    (location: [number, number], zoom = 17) => {
      if (map.current) {
        map.current.setZoomAndCenter(zoom, location, false);
      }
    },
    [map]
  );

  return { search, flyTo };
}

export type { POIResult };
