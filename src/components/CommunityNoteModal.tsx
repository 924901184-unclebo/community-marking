import { useState, useEffect } from 'react';
import { Modal, Input, Upload, Image, Button, message } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { useCommunity } from '@/store';
import { compressImage } from '@/utils/imageUtils';
import { generateId } from '@/utils/idGenerator';
import type { ImageAttachment } from '@/types/community.types';

const { TextArea } = Input;

interface CommunityNoteModalProps {
  communityId: string | null;
  polygonId: string | null;
  open: boolean;
  onClose: () => void;
}

export default function CommunityNoteModal({
  communityId,
  polygonId,
  open,
  onClose,
}: CommunityNoteModalProps) {
  const { getCommunity, updateNote } = useCommunity();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [images, setImages] = useState<ImageAttachment[]>([]);

  const community = communityId ? getCommunity(communityId) : undefined;
  const polygon = community && polygonId
    ? community.polygons.find((p) => p.id === polygonId)
    : undefined;

  // Find the 1-based index for display
  const polygonIndex = community && polygonId
    ? community.polygons.findIndex((p) => p.id === polygonId) + 1
    : 0;

  useEffect(() => {
    if (polygon && open) {
      setTitle(polygon.note.title ?? '');
      setContent(polygon.note.content);
      setImages([...polygon.note.images]);
    }
  }, [polygon, open]);

  const handleSave = async () => {
    if (!communityId || !polygonId) return;
    try {
      await updateNote(communityId, polygonId, { title, content, images });
      message.success('备注已保存');
      onClose();
    } catch {
      message.error('保存失败');
    }
  };

  const handleImageUpload = async (file: File) => {
    try {
      const base64 = await compressImage(file);
      const attachment: ImageAttachment = {
        id: generateId(),
        name: file.name,
        base64,
        size: file.size,
      };
      setImages((prev) => [...prev, attachment]);
    } catch {
      message.error('图片处理失败');
    }
    return false;
  };

  const handleRemoveImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const modalTitle = community
    ? `备注 - ${community.name} - 区域 ${polygonIndex}`
    : '备注';

  return (
    <Modal
      title={modalTitle}
      open={open}
      onOk={handleSave}
      onCancel={onClose}
      okText="保存"
      cancelText="取消"
      width={600}
      destroyOnClose
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>标题</div>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="输入标题..."
            maxLength={50}
          />
        </div>

        <div>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>文字备注</div>
          <TextArea
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="输入备注信息..."
          />
        </div>

        <div>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>图片附件</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            {images.map((img) => (
              <div
                key={img.id}
                style={{
                  position: 'relative',
                  width: 100,
                  height: 100,
                  border: '1px solid #1e3a5f',
                  borderRadius: 4,
                  overflow: 'hidden',
                }}
              >
                <Image
                  src={img.base64}
                  width={100}
                  height={100}
                  style={{ objectFit: 'cover' }}
                  preview={{ mask: '预览' }}
                />
                <Button
                  size="small"
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => handleRemoveImage(img.id)}
                  style={{
                    position: 'absolute',
                    top: 2,
                    right: 2,
                    background: 'rgba(13,31,60,0.85)',
                    borderRadius: '50%',
                    width: 22,
                    height: 22,
                    padding: 0,
                    minWidth: 'unset',
                  }}
                />
              </div>
            ))}
          </div>
          <Upload
            accept="image/*"
            showUploadList={false}
            beforeUpload={handleImageUpload}
          >
            <Button icon={<PlusOutlined />}>添加图片</Button>
          </Upload>
        </div>
      </div>
    </Modal>
  );
}
