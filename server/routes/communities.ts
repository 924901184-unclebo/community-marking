import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/connection.js';
import { authMiddleware, type AuthRequest } from '../middleware/auth.js';

const COMMUNITY_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFD700',
  '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB86FC', '#85C1E9',
  '#FF8C42', '#5DADE2', '#F1948A', '#82E0AA', '#D2B4DE', '#F8C471',
];

const router = Router();
router.use(authMiddleware);

// GET /api/communities — return all communities (with nested polygons, notes, images)
router.get('/', (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;

    const communities = db
      .prepare('SELECT * FROM communities WHERE user_id = ? ORDER BY created_at ASC')
      .all(userId) as any[];

    const polygons = db
      .prepare(
        `SELECT p.* FROM polygons p
         JOIN communities c ON p.community_id = c.id
         WHERE c.user_id = ?`
      )
      .all(userId) as any[];

    const polygonIds = polygons.map((p: any) => p.id);

    let notes: any[] = [];
    let images: any[] = [];

    if (polygonIds.length > 0) {
      const ph = polygonIds.map(() => '?').join(',');
      notes = db.prepare(`SELECT * FROM notes WHERE polygon_id IN (${ph})`).all(...polygonIds) as any[];

      const noteIds = notes.map((n: any) => n.id);
      if (noteIds.length > 0) {
        const ph2 = noteIds.map(() => '?').join(',');
        images = db
          .prepare(`SELECT * FROM image_attachments WHERE note_id IN (${ph2}) ORDER BY sort_order ASC`)
          .all(...noteIds) as any[];
      }
    }

    const imagesByNoteId = new Map<string, any[]>();
    for (const img of images) {
      if (!imagesByNoteId.has(img.note_id)) imagesByNoteId.set(img.note_id, []);
      imagesByNoteId.get(img.note_id)!.push({
        id: img.id,
        name: img.name,
        base64: img.base64,
        size: img.size,
      });
    }

    const notesByPolygonId = new Map<string, any>();
    for (const n of notes) {
      notesByPolygonId.set(n.polygon_id, {
        title: n.title,
        content: n.content,
        images: imagesByNoteId.get(n.id) || [],
        updatedAt: n.updated_at,
      });
    }

    const polygonsByCommunityId = new Map<string, any[]>();
    for (const p of polygons) {
      if (!polygonsByCommunityId.has(p.community_id))
        polygonsByCommunityId.set(p.community_id, []);
      polygonsByCommunityId.get(p.community_id)!.push({
        id: p.id,
        communityId: p.community_id,
        path: JSON.parse(p.path),
        note: notesByPolygonId.get(p.id) || {
          title: '',
          content: '',
          images: [],
          updatedAt: p.created_at,
        },
        createdAt: p.created_at,
      });
    }

    const result = communities.map((c: any) => ({
      id: c.id,
      name: c.name,
      address: c.address,
      location: [c.lng, c.lat] as [number, number],
      color: c.color,
      polygons: polygonsByCommunityId.get(c.id) || [],
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    }));

    res.json(result);
  } catch (err: any) {
    console.error('[GET communities error]', err);
    res.status(500).json({ error: err.message || '获取社区列表失败' });
  }
});

// POST /api/communities — create a new community
router.post('/', (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const { name, address, location } = req.body;

    if (!name || !address || !location || !Array.isArray(location) || location.length !== 2) {
      res.status(400).json({ error: '参数不完整' });
      return;
    }

    const usedColors = (
      db.prepare('SELECT color FROM communities WHERE user_id = ?').all(userId) as any[]
    ).map((r: any) => r.color);

    const available = COMMUNITY_COLORS.filter((c) => !usedColors.includes(c));
    const color = available.length > 0
      ? available[0]
      : COMMUNITY_COLORS[usedColors.length % COMMUNITY_COLORS.length];

    const id = uuidv4();
    const now = new Date().toISOString();
    const [lng, lat] = location;

    db.prepare(
      `INSERT INTO communities (id, user_id, name, address, lng, lat, color, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, userId, name, address, lng, lat, color, now, now);

    res.json({
      id,
      name,
      address,
      location: [lng, lat],
      color,
      polygons: [],
      createdAt: now,
      updatedAt: now,
    });
  } catch (err: any) {
    console.error('[POST community error]', err);
    res.status(500).json({ error: err.message || '创建社区失败' });
  }
});

// PUT /api/communities/:id — update name/color
router.put('/:id', (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const { id } = req.params;
    const { name, color } = req.body;

    const existing = db
      .prepare('SELECT id FROM communities WHERE id = ? AND user_id = ?')
      .get(id, userId) as any;
    if (!existing) {
      res.status(404).json({ error: '社区不存在' });
      return;
    }

    const now = new Date().toISOString();
    const updates: string[] = [];
    const values: any[] = [];

    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (color !== undefined) {
      updates.push('color = ?');
      values.push(color);
    }

    if (updates.length === 0) {
      res.status(400).json({ error: '没有需要更新的字段' });
      return;
    }

    updates.push('updated_at = ?');
    values.push(now);
    values.push(id);

    db.prepare(`UPDATE communities SET ${updates.join(', ')} WHERE id = ?`).run(...values);

    res.json({ success: true });
  } catch (err: any) {
    console.error('[PUT community error]', err);
    res.status(500).json({ error: err.message || '更新社区失败' });
  }
});

// DELETE /api/communities/:id — delete community (cascading)
router.delete('/:id', (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const { id } = req.params;

    const existing = db
      .prepare('SELECT id FROM communities WHERE id = ? AND user_id = ?')
      .get(id, userId) as any;
    if (!existing) {
      res.status(404).json({ error: '社区不存在' });
      return;
    }

    db.prepare('DELETE FROM communities WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (err: any) {
    console.error('[DELETE community error]', err);
    res.status(500).json({ error: err.message || '删除社区失败' });
  }
});

export default router;
