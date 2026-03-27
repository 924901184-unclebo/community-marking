import { useState, useCallback, useMemo } from 'react';
import { Layout, Typography } from 'antd';
import { EnvironmentOutlined, SettingOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { useAMap } from '@/hooks/useAMap';
import { usePublicCommunities } from '@/hooks/usePublicCommunities';
import PublicMapContainer from '@/components/public/PublicMapContainer';
import PublicSearchBar from '@/components/public/PublicSearchBar';
import PublicCommunityList from '@/components/public/PublicCommunityList';
import PublicPolygonPOIModal from '@/components/public/PublicPolygonPOIModal';
import type { Community } from '@/types/community.types';

const { Sider, Content } = Layout;
const { Title } = Typography;

interface SearchTarget {
  communityId: string;
  polygonId: string;
}

export default function PublicViewPage() {
  const { map, isLoaded } = useAMap();
  const { communities, loading, search } = usePublicCommunities();
  const [activeCommunityId, setActiveCommunityId] = useState<string | null>(null);
  const [searchTarget, setSearchTarget] = useState<SearchTarget | null>(null);

  const handleSelectCommunity = useCallback((id: string) => {
    setActiveCommunityId(id);
  }, []);

  const handleSearchSelect = useCallback(
    (community: Community) => {
      setActiveCommunityId(community.id);
      if (map.current) {
        map.current.setZoomAndCenter(17, community.location, false);
      }
    },
    [map]
  );

  const handleSearchPolygon = useCallback((communityId: string, polygonId: string) => {
    setSearchTarget({ communityId, polygonId });
  }, []);

  const handleCloseSearch = useCallback(() => {
    setSearchTarget(null);
  }, []);

  const searchPolygonData = useMemo(() => {
    if (!searchTarget) return { path: [] as [number, number][], title: '' };
    const community = communities.find((c) => c.id === searchTarget.communityId);
    if (!community) return { path: [] as [number, number][], title: '' };
    const polygonIndex = community.polygons.findIndex((p) => p.id === searchTarget.polygonId);
    const polygon = polygonIndex >= 0 ? community.polygons[polygonIndex] : undefined;
    if (!polygon) return { path: [] as [number, number][], title: '' };
    const title = polygon.note.title.trim() || `${community.name} - 区域 ${polygonIndex + 1}`;
    return { path: polygon.path, title };
  }, [searchTarget, communities]);

  return (
    <Layout style={{ height: '100vh', overflow: 'hidden' }}>
      <Sider
        width={360}
        style={{
          background: '#0d1f3c',
          borderRight: '1px solid #1e3a5f',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '4px 0 20px rgba(0,0,0,0.3)',
        }}
      >
        <div
          style={{
            padding: '20px 16px 16px',
            borderBottom: '1px solid #1e3a5f',
            background: 'linear-gradient(180deg, #132744 0%, #0d1f3c 100%)',
          }}
        >
          <Title
            level={4}
            style={{
              margin: '0 0 4px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              color: '#E8EAED',
              fontSize: 18,
              fontWeight: 600,
            }}
          >
            <EnvironmentOutlined style={{ color: '#4A9EFF', textShadow: '0 0 10px rgba(74,158,255,0.5)' }} />
            广州市越秀区学区展示
          </Title>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: 12, color: '#8B9DC3' }}>公共查看</span>
            <Link to="/admin" style={{ fontSize: 12, color: '#4A9EFF', display: 'flex', alignItems: 'center', gap: 4 }}>
              <SettingOutlined style={{ fontSize: 11 }} />
              管理入口
            </Link>
          </div>
          <div
            style={{
              height: 2,
              background: 'linear-gradient(90deg, #4A9EFF, transparent)',
              marginBottom: 14,
              borderRadius: 1,
            }}
          />
          <PublicSearchBar
            communities={communities}
            onSearch={search}
            onSelect={handleSearchSelect}
          />
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: '8px 0' }}>
          <PublicCommunityList
            communities={communities}
            loading={loading}
            activeCommunityId={activeCommunityId}
            onSelectCommunity={handleSelectCommunity}
            onSearchPolygon={handleSearchPolygon}
            mapRef={map}
          />
        </div>
      </Sider>
      <Content style={{ position: 'relative' }}>
        <PublicMapContainer
          mapRef={map}
          isLoaded={isLoaded}
          communities={communities}
          activeCommunityId={activeCommunityId}
          onSelectCommunity={handleSelectCommunity}
          onSearchPolygon={handleSearchPolygon}
        />
      </Content>

      <PublicPolygonPOIModal
        open={searchTarget !== null}
        onClose={handleCloseSearch}
        polygonPath={searchPolygonData.path}
        title={searchPolygonData.title}
        mapRef={map}
      />
    </Layout>
  );
}
