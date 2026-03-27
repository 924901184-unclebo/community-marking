import { useRef, useCallback } from 'react';

interface UsePolygonEditorOptions {
  map: React.RefObject<AMap.Map | null>;
}

export function usePolygonEditor({ map }: UsePolygonEditorOptions) {
  const editorRef = useRef<AMap.PolygonEditor | null>(null);
  const targetRef = useRef<AMap.Polygon | null>(null);
  const originalPathRef = useRef<[number, number][] | null>(null);

  const startEdit = useCallback(
    (polygon: AMap.Polygon) => {
      if (!map.current) return;

      // Save original path for cancel
      const path = polygon.getPath();
      if (path) {
        originalPathRef.current = path.map((p: AMap.LngLat) => [
          p.getLng(),
          p.getLat(),
        ] as [number, number]);
      }

      const editor = new AMap.PolygonEditor(map.current, polygon);
      editorRef.current = editor;
      targetRef.current = polygon;
      editor.open();
    },
    [map]
  );

  const stopEdit = useCallback((): [number, number][] | null => {
    if (!editorRef.current || !targetRef.current) return null;

    editorRef.current.close();
    const path = targetRef.current.getPath();
    const coords: [number, number][] = path
      ? path.map((p: AMap.LngLat) => [p.getLng(), p.getLat()] as [number, number])
      : [];

    editorRef.current = null;
    targetRef.current = null;
    originalPathRef.current = null;
    return coords;
  }, []);

  const cancelEdit = useCallback(() => {
    if (editorRef.current) {
      editorRef.current.close();
    }
    if (targetRef.current && originalPathRef.current) {
      targetRef.current.setPath(originalPathRef.current);
    }
    editorRef.current = null;
    targetRef.current = null;
    originalPathRef.current = null;
  }, []);

  return { startEdit, stopEdit, cancelEdit };
}
