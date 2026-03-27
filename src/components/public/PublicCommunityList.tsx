import { useCallback } from 'react';
import { List, Button, Space, Tooltip, Badge, Empty, Spin } from 'antd';
import { AimOutlined, SearchOutlined, FileTextOutlined } from '@ant-design/icons';
import type { Community } from '@/types/community.types';

interface PublicCommunityListProps {
  communities: Community[];
  loading: boolean;
  activeCommunityId: string | null;
  onSelectCommunity: (id: string) => void;
  onSearchPolygon: (communityId: string, polygonId: string) => void;
  mapRef: React.RefObject<AMap.Map | null>;
}

export default function PublicCommunityList({
  communities,
  loading,
  activeCommunityId,
  onSelectCommunity,
  onSearchPolygon,
  mapRef,
}: PublicCommunityListProps) {
  const handleLocate = useCallback(
    (community: Community) => {
      onSelectCommunity(community.id);
      if (mapRef.current) {
        mapRef.current.setZoomAndCenter(17, community.location, false);
      }
    },
    [onSelectCommunity, mapRef]
  );

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <Spin size="large" />
        <div style={{ marginTop: 12, color: '#8B9DC3' }}>加载数据中...</div>
      </div>
    );
  }

  if (communities.length === 0) {
    return (
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description={<span style={{ color: '#5A6F8E' }}>暂无标注数据</span>}
        style={{ marginTop: 60 }}
      />
    );
  }

  return (
    <List
      dataSource={communities}
      renderItem={(community) => {
        const isActive = activeCommunityId === community.id;
        return (
          <List.Item
            style={{
              padding: '12px 14px',
              backgroundColor: isActive ? 'rgba(74, 158, 255, 0.12)' : '#0d1f3c',
              borderLeft: `4px solid ${community.color}`,
              border: `1px solid ${isActive ? '#4A9EFF' : '#1e3a5f'}`,
              borderLeftWidth: 4,
              borderLeftColor: community.color,
              margin: '4px 12px',
              borderRadius: 8,
              cursor: 'pointer',
            }}
            onClick={() => handleLocate(community)}
          >
            <div style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                  <span style={{ fontWeight: 600, fontSize: 15, color: '#E8EAED', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {community.name}
                  </span>
                  <span style={{ flexShrink: 0, fontSize: 12, padding: '1px 8px', borderRadius: 4, background: 'rgba(74, 158, 255, 0.15)', color: '#4A9EFF', border: '1px solid rgba(74, 158, 255, 0.3)' }}>
                    {community.polygons.length} 个区域
                  </span>
                </div>
              </div>

              <div style={{ fontSize: 12, color: '#5A6F8E', marginBottom: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {community.address}
              </div>

              <Space size={4} onClick={(e) => e.stopPropagation()}>
                <Tooltip title="定位">
                  <Button
                    className="cm-btn-icon"
                    size="small"
                    type="text"
                    icon={<AimOutlined style={{ color: '#8B9DC3' }} />}
                    onClick={() => handleLocate(community)}
                  />
                </Tooltip>
              </Space>

              {community.polygons.length > 0 && (
                <div style={{ marginTop: 6, borderTop: '1px solid #1e3a5f', paddingTop: 6 }}>
                  {community.polygons.map((polygon, index) => {
                    const hasNote =
                      polygon.note.title.trim() !== '' ||
                      polygon.note.content.trim() !== '' ||
                      polygon.note.images.length > 0;
                    return (
                      <div
                        key={polygon.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '2px 0',
                          fontSize: 12,
                          color: '#8B9DC3',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0, flex: 1 }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {polygon.note.title.trim() || `区域 ${index + 1}`}
                          </span>
                          {hasNote && (
                            <Badge dot color="#00E676" offset={[0, 0]}>
                              <FileTextOutlined style={{ color: '#00E676', fontSize: 11 }} />
                            </Badge>
                          )}
                        </span>
                        <Space size={0} onClick={(e) => e.stopPropagation()}>
                          {polygon.path.length >= 3 && (
                            <Tooltip title="查看区域内小区">
                              <Button
                                className="cm-btn-icon"
                                size="small"
                                type="text"
                                icon={<SearchOutlined style={{ fontSize: 11, color: '#4A9EFF' }} />}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSearchPolygon(community.id, polygon.id);
                                }}
                                style={{ fontSize: 11 }}
                              />
                            </Tooltip>
                          )}
                        </Space>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </List.Item>
        );
      }}
    />
  );
}
