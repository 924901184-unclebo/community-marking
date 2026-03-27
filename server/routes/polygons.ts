import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/connection.js';
import { authMiddleware, type AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

// POST /api/polygons — create polygon (auto-creates an empty note)
router.post('/', (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const { communityId, path } = req.body;

    if (!communityId || !path || !Array.isArray(path) || path.length < 3) {
      res.status(400).json({ error: '参数不完整' });
      return;
    }

    const community = db
      .prepare('SELECT id FROM communities WHERE id = ? AND user_id = ?')
      .get(communityId, userId) as any;
    if (!community) {
      res.status(404).json({ error: '社区不存在' });
      return;
    }

    const now = new Date().toISOString();
    const polygonId = uuidv4();
    const noteId = uuidv4();

    db.transaction(() => {
      db.prepare(
        'INSERT INTO polygons (id, community_id, path, created_at) VALUES (?, ?, ?, ?)'
      ).run(polygonId, communityId, JSON.stringify(path), now);

      db.prepare(
        `INSERT INTO notes (id, polygon_id, title, content, updated_at) VALUES (?, ?, '', '', ?)`
      ).run(noteId, polygonId, now);

      db.prepare('UPDATE communities SET updated_at = ? WHERE id = ?').run(now, communityId);
    })();

    res.json({
      id: polygonId,
      communityId,
      path,
      note: {
        title: '',
        content: '',
        images: [],
        updatedAt: now,
      },
      createdAt: now,
    });
  } catch (err: any) {
    console.error('[POST polygon error]', err);
    res.status(500).json({ error: err.message || '创建多边形失败' });
  }
});

// PUT /api/polygons/:id — update polygon path
router.put('/:id', (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const { id } = req.params;
    const { path } = req.body;

    if (!path || !Array.isArray(path) || path.length < 3) {
      res.status(400).json({ error: '路径数据不合法' });
      return;
    }

    const polygon = db
      .prepare(
        `SELECT p.id, p.community_id FROM polygons p
         JOIN communities c ON p.community_id = c.id
         WHERE p.id = ? AND c.user_id = ?`
      )
      .get(id, userId) as any;
    if (!polygon) {
      res.status(404).json({ error: '多边形不存在' });
      return;
    }

    const now = new Date().toISOString();

    db.transaction(() => {
      db.prepare('UPDATE polygons SET path = ? WHERE id = ?').run(JSON.stringify(path), id);
      db.prepare('UPDATE communities SET updated_at = ? WHERE id = ?').run(now, polygon.community_id);
    })();

    res.json({ success: true });
  } catch (err: any) {
    console.error('[PUT polygon error]', err);
    res.status(500).json({ error: err.message || '更新多边形失败' });
  }
});

// DELETE /api/polygons/:id — delete polygon (cascading notes + images)
router.delete('/:id', (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const { id } = req.params;

    const polygon = db
      .prepare(
        `SELECT p.id, p.community_id FROM polygons p
         JOIN communities c ON p.community_id = c.id
         WHERE p.id = ? AND c.user_id = ?`
      )
      .get(id, userId) as any;
    if (!polygon) {
      res.status(404).json({ error: '多边形不存在' });
      return;
    }

    const now = new Date().toISOString();

    db.transaction(() => {
      db.prepare('DELETE FROM polygons WHERE id = ?').run(id);
      db.prepare('UPDATE communities SET updated_at = ? WHERE id = ?').run(now, polygon.community_id);
    })();

    res.json({ success: true });
  } catch (err: any) {
    console.error('[DELETE polygon error]', err);
    res.status(500).json({ error: err.message || '删除多边形失败' });
  }
});

export default router;
