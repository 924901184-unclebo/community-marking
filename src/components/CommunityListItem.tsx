import { useCallback } from 'react';
import { List, Button, Space, Popconfirm, Tooltip, Badge } from 'antd';
import {
  AimOutlined,
  EditOutlined,
  DeleteOutlined,
  PlusOutlined,
  FileTextOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import type { Community } from '@/types/community.types';

interface CommunityListItemProps {
  community: Community;
  isActive: boolean;
  isDrawing: boolean;
  onLocate: (id: string) => void;
  onDraw: (id: string) => void;
  onEditNote: (communityId: string, polygonId: string) => void;
  onSearchPolygon: (communityId: string, polygonId: string) => void;
  onDeleteCommunity: (id: string) => void;
  onDeletePolygon: (communityId: string, polygonId: string) => void;
}

export default function CommunityListItem({
  community,
  isActive,
  isDrawing,
  onLocate,
  onDraw,
  onEditNote,
  onSearchPolygon,
  onDeleteCommunity,
  onDeletePolygon,
}: CommunityListItemProps) {
  const handleLocate = useCallback(
    () => onLocate(community.id),
    [community.id, onLocate]
  );
  const handleDraw = useCallback(
    () => onDraw(community.id),
    [community.id, onDraw]
  );
  const handleDelete = useCallback(
    () => onDeleteCommunity(community.id),
    [community.id, onDeleteCommunity]
  );

  return (
    <List.Item
      className={`cm-list-item${isActive ? ' cm-list-item--active' : ''}`}
      style={{
        padding: '12px 14px',
        backgroundColor: isActive ? 'rgba(74, 158, 255, 0.12)' : '#0d1f3c',
        borderLeft: `4px solid ${community.color}`,
        border: `1px solid ${isActive ? '#4A9EFF' : '#1e3a5f'}`,
        borderLeftWidth: 4,
        borderLeftColor: community.color,
        marginBottom: 4,
        margin: '4px 12px',
        borderRadius: 8,
        cursor: 'pointer',
      }}
      onClick={handleLocate}
    >
      <div style={{ width: '100%' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 4,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
            <span
              style={{
                fontWeight: 600,
                fontSize: 15,
                color: '#E8EAED',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {community.name}
            </span>
            <span
              style={{
                flexShrink: 0,
                fontSize: 12,
                padding: '1px 8px',
                borderRadius: 4,
                background: 'rgba(74, 158, 255, 0.15)',
                color: '#4A9EFF',
                border: '1px solid rgba(74, 158, 255, 0.3)',
              }}
            >
              {community.polygons.length} 个区域
            </span>
          </div>
        </div>

        <div
          style={{
            fontSize: 12,
            color: '#5A6F8E',
            marginBottom: 6,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {community.address}
        </div>

        <Space size={4} onClick={(e) => e.stopPropagation()}>
          <Tooltip title="定位">
            <Button
              className="cm-btn-icon"
              size="small"
              type="text"
              icon={<AimOutlined style={{ color: '#8B9DC3' }} />}
              onClick={handleLocate}
            />
          </Tooltip>
          <Tooltip title="绘制区域">
            <Button
              className="cm-btn-icon"
              size="small"
              type="text"
              icon={<PlusOutlined style={{ color: '#8B9DC3' }} />}
              onClick={handleDraw}
              loading={isDrawing}
            />
          </Tooltip>
          <Popconfirm
            title="确认删除"
            description={`确定删除「${community.name}」及其所有标注？`}
            onConfirm={handleDelete}
            okText="确认"
            cancelText="取消"
          >
            <Tooltip title="删除">
              <Button
                className="cm-btn-icon cm-btn-danger"
                size="small"
                type="text"
                danger
                icon={<DeleteOutlined />}
              />
            </Tooltip>
          </Popconfirm>
        </Space>

        {/* Polygon sub-list with per-polygon note */}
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
                    <Tooltip title="备注">
                      <Button
                        className="cm-btn-icon"
                        size="small"
                        type="text"
                        icon={<EditOutlined style={{ fontSize: 11, color: '#8B9DC3' }} />}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditNote(community.id, polygon.id);
                        }}
                        style={{ fontSize: 11 }}
                      />
                    </Tooltip>
                    <Popconfirm
                      title="确认删除此区域？"
                      onConfirm={(e) => {
                        e?.stopPropagation();
                        onDeletePolygon(community.id, polygon.id);
                      }}
                      okText="确认"
                      cancelText="取消"
                    >
                      <Button
                        className="cm-btn-icon cm-btn-danger"
                        size="small"
                        type="text"
                        danger
                        icon={<DeleteOutlined style={{ fontSize: 11 }} />}
                        onClick={(e) => e.stopPropagation()}
                        style={{ fontSize: 11 }}
                      />
                    </Popconfirm>
                  </Space>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </List.Item>
  );
}
