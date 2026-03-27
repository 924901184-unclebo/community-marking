import { useState, useCallback, useMemo } from 'react';
import { Layout, Typography, Button, Tooltip } from 'antd';
import { EnvironmentOutlined, LogoutOutlined } from '@ant-design/icons';
import { useAMap } from '@/hooks/useAMap';
import { useCommunity, useAuth } from '@/store';
import MapContainer from '@/components/MapContainer';
import SearchBar from '@/components/SearchBar';
import CommunityList from '@/components/CommunityList';
import DrawingToolbar from '@/components/DrawingToolbar';
import CommunityNoteModal from '@/components/CommunityNoteModal';
import PolygonPOIModal from '@/components/PolygonPOIModal';

const { Sider, Content } = Layout;
const { Title } = Typography;

interface NoteTarget {
  communityId: string;
  polygonId: string;
}

interface SearchTarget {
  communityId: string;
  polygonId: string;
}

export default function MainLayout() {
  const { map, isLoaded } = useAMap();
  const { communities } = useCommunity();
  const { user, logout } = useAuth();
  const [noteTarget, setNoteTarget] = useState<NoteTarget | null>(null);
  const [searchTarget, setSearchTarget] = useState<SearchTarget | null>(null);

  const handleEditNote = useCallback((communityId: string, polygonId: string) => {
    setNoteTarget({ communityId, polygonId });
  }, []);

  const handleCloseNote = useCallback(() => {
    setNoteTarget(null);
  }, []);

  const handleSearchPolygon = useCallback((communityId: string, polygonId: string) => {
    setSearchTarget({ communityId, polygonId });
  }, []);

  const handleCloseSearch = useCallback(() => {
    setSearchTarget(null);
  }, []);

  // Derive polygon path and title for the search modal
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
            <span style={{ fontSize: 12, color: '#8B9DC3' }}>{user?.username}</span>
            <Tooltip title="退出登录">
              <Button
                type="text"
                size="small"
                icon={<LogoutOutlined />}
                onClick={logout}
                style={{ color: '#8B9DC3' }}
              />
            </Tooltip>
          </div>
          <div
            style={{
              height: 2,
              background: 'linear-gradient(90deg, #4A9EFF, transparent)',
              marginBottom: 14,
              borderRadius: 1,
            }}
          />
          <SearchBar mapRef={map} />
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: '8px 0' }}>
          <CommunityList mapRef={map} onEditNote={handleEditNote} onSearchPolygon={handleSearchPolygon} />
        </div>
      </Sider>
      <Content style={{ position: 'relative' }}>
        <MapContainer mapRef={map} isLoaded={isLoaded} onEditNote={handleEditNote} onSearchPolygon={handleSearchPolygon} />
        <DrawingToolbar />
      </Content>

      <CommunityNoteModal
        communityId={noteTarget?.communityId ?? null}
        polygonId={noteTarget?.polygonId ?? null}
        open={noteTarget !== null}
        onClose={handleCloseNote}
      />

      <PolygonPOIModal
        open={searchTarget !== null}
        onClose={handleCloseSearch}
        polygonPath={searchPolygonData.path}
        title={searchPolygonData.title}
        mapRef={map}
      />
    </Layout>
  );
}
