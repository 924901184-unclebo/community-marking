import { useCallback } from 'react';
import { List, Empty } from 'antd';
import { useCommunity, useMapState } from '@/store';
import CommunityListItem from './CommunityListItem';

interface CommunityListProps {
  mapRef: React.RefObject<AMap.Map | null>;
  onEditNote: (communityId: string, polygonId: string) => void;
  onSearchPolygon: (communityId: string, polygonId: string) => void;
}

export default function CommunityList({
  mapRef,
  onEditNote,
  onSearchPolygon,
}: CommunityListProps) {
  const { communities, deleteCommunity, deletePolygon } = useCommunity();
  const { mapState, selectCommunity, startDrawing } = useMapState();

  const handleLocate = useCallback(
    (communityId: string) => {
      const community = communities.find((c) => c.id === communityId);
      if (community && mapRef.current) {
        mapRef.current.setZoomAndCenter(17, community.location, false);
        selectCommunity(communityId);
      }
    },
    [communities, mapRef, selectCommunity]
  );

  const handleDraw = useCallback(
    (communityId: string) => {
      const community = communities.find((c) => c.id === communityId);
      if (community && mapRef.current) {
        mapRef.current.setZoomAndCenter(17, community.location, false);
      }
      startDrawing(communityId);
    },
    [communities, mapRef, startDrawing]
  );

  const handleDeleteCommunity = useCallback(
    (communityId: string) => {
      deleteCommunity(communityId);
    },
    [deleteCommunity]
  );

  const handleDeletePolygon = useCallback(
    (communityId: string, polygonId: string) => {
      deletePolygon(communityId, polygonId);
    },
    [deletePolygon]
  );

  if (communities.length === 0) {
    return (
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description={<span style={{ color: '#5A6F8E' }}>暂无标注小区，请在上方搜索添加</span>}
        style={{ marginTop: 40 }}
      />
    );
  }

  return (
    <List
      dataSource={communities}
      renderItem={(community) => (
        <CommunityListItem
          key={community.id}
          community={community}
          isActive={mapState.activeCommunityId === community.id}
          isDrawing={
            mapState.drawingMode === 'drawing' &&
            mapState.activeCommunityId === community.id
          }
          onLocate={handleLocate}
          onDraw={handleDraw}
          onEditNote={onEditNote}
          onSearchPolygon={onSearchPolygon}
          onDeleteCommunity={handleDeleteCommunity}
          onDeletePolygon={handleDeletePolygon}
        />
      )}
    />
  );
}
