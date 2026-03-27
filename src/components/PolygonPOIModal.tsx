import { useState, useEffect } from 'react';
import { Modal, List, Empty, Spin } from 'antd';
import { EnvironmentOutlined } from '@ant-design/icons';
import { usePolygonPOISearch } from '@/hooks/usePolygonPOISearch';
import type { POIInPolygon } from '@/hooks/usePolygonPOISearch';

interface PolygonPOIModalProps {
  open: boolean;
  onClose: () => void;
  polygonPath: [number, number][];
  title: string;
  mapRef: React.RefObject<AMap.Map | null>;
}

export default function PolygonPOIModal({
  open,
  onClose,
  polygonPath,
  title,
  mapRef,
}: PolygonPOIModalProps) {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<POIInPolygon[]>([]);
  const { searchInPolygon } = usePolygonPOISearch({ map: mapRef });

  useEffect(() => {
    if (open && polygonPath.length >= 3) {
      setLoading(true);
      setResults([]);
      searchInPolygon(polygonPath).then((pois) => {
        setResults(pois);
        setLoading(false);
      });
    }
  }, [open, polygonPath, searchInPolygon]);

  return (
    <Modal
      title={`区域内小区 - ${title}`}
      open={open}
      onCancel={onClose}
      footer={null}
      width={500}
      destroyOnClose
    >
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <Spin size="large" />
          <div style={{ marginTop: 12, color: '#8B9DC3' }}>正在搜索区域内小区...</div>
        </div>
      ) : results.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={<span style={{ color: '#5A6F8E' }}>该区域内未找到小区</span>}
        />
      ) : (
        <>
          <div style={{ marginBottom: 12, color: '#8B9DC3', fontSize: 13 }}>
            共找到 {results.length} 个小区
          </div>
          <List
            size="small"
            dataSource={results}
            style={{ maxHeight: 400, overflow: 'auto' }}
            renderItem={(item, index) => (
              <List.Item
                style={{
                  padding: '10px 12px',
                  borderBottom: '1px solid #1e3a5f',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, width: '100%' }}>
                  <span
                    style={{
                      flexShrink: 0,
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      background: 'rgba(74, 158, 255, 0.15)',
                      color: '#4A9EFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {index + 1}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 500,
                        color: '#E8EAED',
                        fontSize: 14,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <EnvironmentOutlined style={{ color: '#4A9EFF', marginRight: 6, fontSize: 12 }} />
                      {item.name}
                    </div>
                    {item.address && (
                      <div
                        style={{
                          fontSize: 12,
                          color: '#5A6F8E',
                          marginTop: 2,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.address}
                      </div>
                    )}
                  </div>
                </div>
              </List.Item>
            )}
          />
        </>
      )}
    </Modal>
  );
}
