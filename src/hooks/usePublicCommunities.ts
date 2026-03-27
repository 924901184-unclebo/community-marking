import { useState, useEffect, useCallback, useRef } from 'react';
import { publicApi } from '@/utils/publicApi';
import type { Community } from '@/types/community.types';

export function usePublicCommunities() {
  const [allCommunities, setAllCommunities] = useState<Community[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const keywordRef = useRef('');

  useEffect(() => {
    publicApi
      .get<Community[]>('/api/public/communities')
      .then((data) => {
        setAllCommunities(data);
        setCommunities(data);
      })
      .catch((err) => {
        console.error('Failed to load public communities:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const search = useCallback(
    async (keyword: string) => {
      const trimmed = keyword.trim();
      keywordRef.current = trimmed;

      if (!trimmed) {
        setCommunities(allCommunities);
        return;
      }

      try {
        const results = await publicApi.get<Community[]>(
          `/api/public/communities/search?keyword=${encodeURIComponent(trimmed)}`
        );
        // Only apply if this is still the latest search
        if (keywordRef.current === trimmed) {
          setCommunities(results);
        }
      } catch (err) {
        console.error('Search error:', err);
      }
    },
    [allCommunities]
  );

  const clearSearch = useCallback(() => {
    keywordRef.current = '';
    setCommunities(allCommunities);
  }, [allCommunities]);

  return { communities, allCommunities, loading, search, clearSearch };
}
