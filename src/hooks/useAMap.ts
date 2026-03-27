import { useEffect, useRef, useState } from 'react';
import { MAP_CONTAINER_ID, DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from '@/constants/map';

export function useAMap() {
  const mapRef = useRef<AMap.Map | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (mapRef.current) return;

    const map = new AMap.Map(MAP_CONTAINER_ID, {
      zoom: DEFAULT_MAP_ZOOM,
      center: DEFAULT_MAP_CENTER,
      mapStyle: 'amap://styles/darkblue',
    });

    mapRef.current = map;
    setIsLoaded(true);

    return () => {
      mapRef.current = null;
    };
  }, []);

  return { map: mapRef, isLoaded };
}
