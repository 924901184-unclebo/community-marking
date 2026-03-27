import { useEffect, useRef, useCallback } from 'react';
import { MAP_CONTAINER_ID } from '@/constants/map';
import { usePolygonDrawer } from '@/hooks/usePolygonDrawer';
import { usePolygonEditor } from '@/hooks/usePolygonEditor';
import { useCommunity, useMapState } from '@/store';
import type { Community, PolygonArea } from '@/types/community.types';
import { getPolygonCenter, hasNoteContent, buildInfoWindowContent, NOTE_MARKER_HTML } from '@/utils/mapUtils';

interface MapContainerProps {
  mapRef: React.RefObject<AMap.Map | null>;
  isLoaded: boolean;
  onEditNote: (communityId: string, polygonId: string) => void;
  onSearchPolygon: (communityId: string, polygonId: string) => void;
}

export default function MapContainer({ mapRef, isLoaded, onEditNote, onSearchPolygon }: MapContainerProps) {
  const { communities, addPolygon, updatePolygon } = useCommunity();
  const { mapState, finish, selectCommunity, startEditing } = useMapState();
  const overlayMapRef = useRef<Map<string, AMap.Polygon>>(new Map());
  const markerMapRef = useRef<Map<string, AMap.Marker>>(new Map());
  const locationMarkerMapRef = useRef<Map<string, AMap.Marker>>(new Map());
  const infoWindowRef = useRef<AMap.InfoWindow | null>(null);
  const contextMenuRef = useRef<AMap.ContextMenu | null>(null);

  // Polygon drawer
  const onDrawComplete = useCallback(
    (path: [number, number][]) => {
      if (mapState.activeCommunityId) {
        addPolygon(mapState.activeCommunityId, path);
        finish();
      }
    },
    [mapState.activeCommunityId, addPolygon, finish]
  );

  const activeCommunity = communities.find(
    (c) => c.id === mapState.activeCommunityId
  );

  const { startDraw, cancelDraw } = usePolygonDrawer({
    map: mapRef,
    onComplete: onDrawComplete,
    polygonOptions: activeCommunity
      ? {
          fillColor: activeCommunity.color,
          strokeColor: activeCommunity.color,
        }
      : undefined,
  });

  // Polygon editor
  const { startEdit, stopEdit, cancelEdit } = usePolygonEditor({
    map: mapRef,
  });

  // Expose draw/edit controls via window for toolbar access
  useEffect(() => {
    (window as any).__mapControls = {
      startDraw,
      cancelDraw,
      startEdit,
      stopEdit,
      cancelEdit,
    };
    return () => {
      delete (window as any).__mapControls;
    };
  }, [startDraw, cancelDraw, startEdit, stopEdit, cancelEdit]);

  // Sync polygons + note markers to map
  useEffect(() => {
    if (!isLoaded || !mapRef.current) return;

    const map = mapRef.current;
    const currentOverlays = overlayMapRef.current;
    const currentMarkers = markerMapRef.current;

    // Lazy-create a shared InfoWindow
    if (!infoWindowRef.current) {
      infoWindowRef.current = new AMap.InfoWindow({
        isCustom: false,
        offset: new AMap.Pixel(0, -16),
      });
    }

    // Build desired state
    const desiredPolygons = new Map<
      string,
      { community: Community; polygon: PolygonArea; index: number }
    >();
    for (const community of communities) {
      for (let i = 0; i < community.polygons.length; i++) {
        const polygon = community.polygons[i];
        desiredPolygons.set(polygon.id, { community, polygon, index: i + 1 });
      }
    }

    // --- Sync polygon overlays ---
    // Remove deleted
    for (const [id, overlay] of currentOverlays) {
      if (!desiredPolygons.has(id)) {
        map.remove(overlay);
        currentOverlays.delete(id);
      }
    }

    // Add or update
    for (const [id, { community, polygon: polyData }] of desiredPolygons) {
      const existing = currentOverlays.get(id);
      if (existing) {
        existing.setPath(polyData.path);
        existing.setOptions({
          fillColor: community.color,
          strokeColor: community.color,
          fillOpacity:
            mapState.activeCommunityId === community.id ? 0.45 : 0.3,
          strokeWeight:
            mapState.activeCommunityId === community.id ? 3 : 2,
        });
      } else {
        const polygon = new AMap.Polygon({
          path: polyData.path,
          fillColor: community.color,
          fillOpacity: 0.3,
          strokeColor: community.color,
          strokeWeight: 2,
          strokeOpacity: 0.8,
          cursor: 'pointer',
          extData: {
            communityId: community.id,
            polygonId: id,
          },
        });

        polygon.on('click', () => {
          const data = polygon.getExtData();
          selectCommunity(data.communityId);
        });

        polygon.on('dblclick', () => {
          const data = polygon.getExtData();
          startEditing(data.communityId, data.polygonId);
          startEdit(polygon);
        });

        polygon.on('rightclick', (e: any) => {
          const data = polygon.getExtData();
          if (!contextMenuRef.current) {
            contextMenuRef.current = new AMap.ContextMenu();
          }
          const menu = contextMenuRef.current;
          menu.clearItems();
          menu.addItem('查看区域内小区', () => {
            onSearchPolygon(data.communityId, data.polygonId);
            menu.close();
          }, 0);
          menu.open(map, [e.lnglat.getLng(), e.lnglat.getLat()]);
        });

        map.add(polygon);
        currentOverlays.set(id, polygon);
      }
    }

    // --- Sync note markers ---
    // Remove markers for deleted polygons or polygons without notes
    for (const [id, marker] of currentMarkers) {
      const desired = desiredPolygons.get(id);
      if (!desired || !hasNoteContent(desired.polygon.note)) {
        map.remove(marker);
        currentMarkers.delete(id);
      }
    }

    // Add or update markers for polygons with notes
    for (const [id, { community, polygon: polyData, index }] of desiredPolygons) {
      if (!hasNoteContent(polyData.note)) continue;

      const center = getPolygonCenter(polyData.path);
      const existing = currentMarkers.get(id);

      if (existing) {
        // Update position in case polygon path changed
        existing.setPosition(center);
        // Update extData to carry latest note
        existing.setExtData({
          communityId: community.id,
          polygonId: id,
          communityName: community.name,
          polygonIndex: index,
          note: polyData.note,
        });
      } else {
        const marker = new AMap.Marker({
          position: center,
          content: NOTE_MARKER_HTML,
          anchor: 'center',
          zIndex: 110,
          cursor: 'pointer',
          extData: {
            communityId: community.id,
            polygonId: id,
            communityName: community.name,
            polygonIndex: index,
            note: polyData.note,
          },
        });

        marker.on('click', () => {
          const data = marker.getExtData();
          const infoWin = infoWindowRef.current;
          if (infoWin && map) {
            const content = buildInfoWindowContent(
              data.communityName,
              data.polygonIndex,
              data.note
            );
            infoWin.setContent(content);
            infoWin.open(map, marker.getPosition() as unknown as [number, number]);
          }
        });

        map.add(marker);
        currentMarkers.set(id, marker);
      }
    }

    // --- Sync community location markers ---
    const currentLocMarkers = locationMarkerMapRef.current;
    const desiredCommunityIds = new Set(communities.map((c) => c.id));

    // Remove deleted
    for (const [id, marker] of currentLocMarkers) {
      if (!desiredCommunityIds.has(id)) {
        map.remove(marker);
        currentLocMarkers.delete(id);
      }
    }

    // Add or update
    for (const community of communities) {
      const existing = currentLocMarkers.get(community.id);
      const markerHtml = `<div style="
        display:flex;flex-direction:column;align-items:center;cursor:pointer;
      "><div style="
        width:22px;height:22px;
        background:${community.color};
        border:3px solid rgba(255,255,255,0.8);
        border-radius:50%;
        box-shadow:0 0 12px ${community.color}80, 0 2px 8px rgba(0,0,0,0.4);
      "></div><div style="
        margin-top:3px;
        padding:3px 10px;
        background:rgba(13,31,60,0.85);
        backdrop-filter:blur(8px);
        border-radius:6px;
        font-size:13px;
        font-weight:600;
        color:#E8EAED;
        white-space:nowrap;
        box-shadow:0 2px 10px rgba(0,0,0,0.4);
        max-width:150px;
        overflow:hidden;
        text-overflow:ellipsis;
        border:1px solid ${community.color}80;
      ">${community.name}</div></div>`;

      if (existing) {
        existing.setPosition(community.location);
        existing.setContent(markerHtml);
      } else {
        const marker = new AMap.Marker({
          position: community.location,
          content: markerHtml,
          anchor: 'center',
          zIndex: 100,
          cursor: 'pointer',
          extData: { communityId: community.id },
        });

        marker.on('click', () => {
          selectCommunity(community.id);
        });

        map.add(marker);
        currentLocMarkers.set(community.id, marker);
      }
    }
  }, [
    communities,
    isLoaded,
    mapRef,
    mapState.activeCommunityId,
    selectCommunity,
    startEditing,
    startEdit,
    onEditNote,
    onSearchPolygon,
  ]);

  // Handle drawing mode changes
  useEffect(() => {
    if (mapState.drawingMode === 'drawing') {
      startDraw();
    } else if (mapState.drawingMode === 'idle') {
      cancelDraw();
    }
  }, [mapState.drawingMode, startDraw, cancelDraw]);

  // Handle saving polygon edits
  useEffect(() => {
    (window as any).__savePolygonEdit = () => {
      const newPath = stopEdit();
      if (
        newPath &&
        mapState.activeCommunityId &&
        mapState.activePolygonId
      ) {
        updatePolygon(
          mapState.activeCommunityId,
          mapState.activePolygonId,
          newPath
        );
      }
      finish();
    };
    (window as any).__cancelPolygonEdit = () => {
      cancelEdit();
      finish();
    };
    return () => {
      delete (window as any).__savePolygonEdit;
      delete (window as any).__cancelPolygonEdit;
    };
  }, [
    stopEdit,
    cancelEdit,
    finish,
    updatePolygon,
    mapState.activeCommunityId,
    mapState.activePolygonId,
  ]);

  return (
    <div
      id={MAP_CONTAINER_ID}
      style={{ width: '100%', height: '100%' }}
    />
  );
}
