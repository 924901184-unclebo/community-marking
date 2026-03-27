import { Button, Space } from 'antd';
import { useMapState, useCommunity } from '@/store';

export default function DrawingToolbar() {
  const { mapState, finish, clearSelection } = useMapState();
  const { communities } = useCommunity();

  const activeCommunity = communities.find(
    (c) => c.id === mapState.activeCommunityId
  );

  if (mapState.drawingMode === 'idle' && !mapState.activeCommunityId) {
    return null;
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: 10,
        right: 10,
        zIndex: 1000,
        background: 'rgba(13, 31, 60, 0.85)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        padding: '12px 18px',
        borderRadius: 12,
        border: '1px solid rgba(74, 158, 255, 0.2)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      {activeCommunity && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              backgroundColor: activeCommunity.color,
              boxShadow: `0 0 8px ${activeCommunity.color}80`,
            }}
          />
          <span style={{ fontWeight: 600, color: '#E8EAED' }}>{activeCommunity.name}</span>
        </div>
      )}

      {mapState.drawingMode === 'drawing' && (
        <>
          <div
            style={{
              fontSize: 12,
              padding: '3px 10px',
              borderRadius: 4,
              background: 'rgba(0, 212, 255, 0.15)',
              color: '#00D4FF',
              border: '1px solid rgba(0, 212, 255, 0.3)',
              textAlign: 'center',
            }}
          >
            绘制中 - 点击地图添加顶点，双击完成
          </div>
          <Button
            size="small"
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              borderColor: 'rgba(255, 255, 255, 0.15)',
              color: '#8B9DC3',
            }}
            onClick={() => {
              (window as any).__mapControls?.cancelDraw();
              finish();
            }}
          >
            取消绘制
          </Button>
        </>
      )}

      {mapState.drawingMode === 'editing' && (
        <>
          <div
            style={{
              fontSize: 12,
              padding: '3px 10px',
              borderRadius: 4,
              background: 'rgba(255, 183, 77, 0.15)',
              color: '#FFB74D',
              border: '1px solid rgba(255, 183, 77, 0.3)',
              textAlign: 'center',
            }}
          >
            编辑中 - 拖拽顶点调整范围
          </div>
          <Space>
            <Button
              size="small"
              type="primary"
              onClick={() => {
                (window as any).__savePolygonEdit?.();
              }}
            >
              保存
            </Button>
            <Button
              size="small"
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                borderColor: 'rgba(255, 255, 255, 0.15)',
                color: '#8B9DC3',
              }}
              onClick={() => {
                (window as any).__cancelPolygonEdit?.();
              }}
            >
              取消
            </Button>
          </Space>
        </>
      )}

      {mapState.drawingMode === 'idle' && mapState.activeCommunityId && (
        <Button
          size="small"
          type="link"
          style={{ color: '#4A9EFF' }}
          onClick={clearSelection}
        >
          取消选中
        </Button>
      )}
    </div>
  );
}
