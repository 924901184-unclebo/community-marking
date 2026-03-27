import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/connection.js';
import { authMiddleware, type AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

// PUT /api/polygons/:polygonId/note — update note (title, content, images)
router.put('/:polygonId/note', (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const { polygonId } = req.params;
    const { title, content, images } = req.body;

    const polygon = db
      .prepare(
        `SELECT p.id, p.community_id FROM polygons p
         JOIN communities c ON p.community_id = c.id
         WHERE p.id = ? AND c.user_id = ?`
      )
      .get(polygonId, userId) as any;
    if (!polygon) {
      res.status(404).json({ error: '多边形不存在' });
      return;
    }

    const now = new Date().toISOString();

    const note = db
      .prepare('SELECT id FROM notes WHERE polygon_id = ?')
      .get(polygonId) as any;

    db.transaction(() => {
      let noteId: string;

      if (note) {
        noteId = note.id;
        const updates: string[] = [];
        const values: any[] = [];

        if (title !== undefined) {
          updates.push('title = ?');
          values.push(title);
        }
        if (content !== undefined) {
          updates.push('content = ?');
          values.push(content);
        }
        updates.push('updated_at = ?');
        values.push(now);
        values.push(noteId);

        db.prepare(`UPDATE notes SET ${updates.join(', ')} WHERE id = ?`).run(...values);
      } else {
        noteId = uuidv4();
        db.prepare(
          `INSERT INTO notes (id, polygon_id, title, content, updated_at) VALUES (?, ?, ?, ?, ?)`
        ).run(noteId, polygonId, title || '', content || '', now);
      }

      if (images !== undefined && Array.isArray(images)) {
        db.prepare('DELETE FROM image_attachments WHERE note_id = ?').run(noteId);

        const insertImg = db.prepare(
          `INSERT INTO image_attachments (id, note_id, name, base64, size, sort_order)
           VALUES (?, ?, ?, ?, ?, ?)`
        );

        for (let i = 0; i < images.length; i++) {
          const img = images[i];
          const imgId = img.id || uuidv4();
          insertImg.run(imgId, noteId, img.name || '', img.base64, img.size || 0, i);
        }
      }

      db.prepare('UPDATE communities SET updated_at = ? WHERE id = ?').run(now, polygon.community_id);
    })();

    const updatedNote = db.prepare('SELECT * FROM notes WHERE polygon_id = ?').get(polygonId) as any;
    const noteImages = db
      .prepare('SELECT * FROM image_attachments WHERE note_id = ? ORDER BY sort_order ASC')
      .all(updatedNote.id) as any[];

    res.json({
      title: updatedNote.title,
      content: updatedNote.content,
      images: noteImages.map((img: any) => ({
        id: img.id,
        name: img.name,
        base64: img.base64,
        size: img.size,
      })),
      updatedAt: updatedNote.updated_at,
    });
  } catch (err: any) {
    console.error('[PUT note error]', err);
    res.status(500).json({ error: err.message || '更新备注失败' });
  }
});

export default router;
