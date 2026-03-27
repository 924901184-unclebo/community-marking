import { useCallback } from 'react';
import { api } from '@/utils/api';

export interface POIInPolygon {
  name: string;
  address: string;
  location: [number, number];
}

interface UsePolygonPOISearchOptions {
  map: React.RefObject<AMap.Map | null>;
  endpoint?: string;
  fetchFn?: <T>(url: string, data?: any) => Promise<T>;
}

export function usePolygonPOISearch({
  map,
  endpoint = '/api/poi/search-in-bounds',
  fetchFn,
}: UsePolygonPOISearchOptions) {
  const post = fetchFn || api.post;

  const searchInPolygon = useCallback(
    async (path: [number, number][]): Promise<POIInPolygon[]> => {
      if (!map.current || path.length < 3) return [];

      // Compute bounding box
      let minLng = Infinity, maxLng = -Infinity;
      let minLat = Infinity, maxLat = -Infinity;
      for (const [lng, lat] of path) {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }

      const ring = path.map(([lng, lat]) => new AMap.LngLat(lng, lat));
      const allResults: POIInPolygon[] = [];
      const seen = new Set<string>();

      for (let i = 1; i <= 6; i++) {
        try {
          const data = await post<{ pois: POIInPolygon[]; count: number }>(
            endpoint,
            {
              bounds: { minLng, minLat, maxLng, maxLat },
              keywords: '住宅区',
              types: '120000',
              pageIndex: i,
              pageSize: 50,
            }
          );

          if (!data.pois || data.pois.length === 0) break;

          for (const poi of data.pois) {
            const lnglat = new AMap.LngLat(poi.location[0], poi.location[1]);
            if (
              AMap.GeometryUtil.isPointInRing(lnglat, ring) &&
              !seen.has(poi.name)
            ) {
              seen.add(poi.name);
              allResults.push(poi);
            }
          }
        } catch (err) {
          console.error('Polygon POI search error:', err);
          break;
        }
      }

      return allResults;
    },
    [map, endpoint, post]
  );

  return { searchInPolygon };
}
