import { useRef, useCallback } from 'react';

interface UsePolygonDrawerOptions {
  map: React.RefObject<AMap.Map | null>;
  onComplete: (path: [number, number][]) => void;
  polygonOptions?: {
    fillColor?: string;
    fillOpacity?: number;
    strokeColor?: string;
    strokeWeight?: number;
    strokeOpacity?: number;
  };
}

export function usePolygonDrawer({
  map,
  onComplete,
  polygonOptions,
}: UsePolygonDrawerOptions) {
  const mouseToolRef = useRef<AMap.MouseTool | null>(null);
  const isDrawingRef = useRef(false);

  const startDraw = useCallback(() => {
    if (!map.current || isDrawingRef.current) return;

    const mouseTool = new AMap.MouseTool(map.current);
    mouseToolRef.current = mouseTool;
    isDrawingRef.current = true;

    mouseTool.on('draw', (e: any) => {
      const path: [number, number][] = e.obj
        .getPath()
        .map((p: AMap.LngLat) => [p.getLng(), p.getLat()] as [number, number]);

      map.current?.remove(e.obj);
      mouseTool.close(true);
      mouseToolRef.current = null;
      isDrawingRef.current = false;

      if (path.length >= 3) {
        onComplete(path);
      }
    });

    mouseTool.polygon({
      fillColor: polygonOptions?.fillColor ?? '#1890ff',
      fillOpacity: polygonOptions?.fillOpacity ?? 0.3,
      strokeColor: polygonOptions?.strokeColor ?? '#1890ff',
      strokeWeight: polygonOptions?.strokeWeight ?? 2,
      strokeOpacity: polygonOptions?.strokeOpacity ?? 0.8,
    });
  }, [map, onComplete, polygonOptions]);

  const cancelDraw = useCallback(() => {
    if (mouseToolRef.current) {
      mouseToolRef.current.close(true);
      mouseToolRef.current = null;
    }
    isDrawingRef.current = false;
  }, []);

  return { startDraw, cancelDraw, isDrawing: isDrawingRef };
}
