import { Router } from 'express';
import db from '../db/connection.js';
import { searchInBounds } from '../services/amapService.js';

const router = Router();

/** Assemble full community data (polygons + notes + images) from raw rows */
function assembleCommunities(communities: any[]) {
  if (communities.length === 0) return [];

  const communityIds = communities.map((c: any) => c.id);
  const ph = communityIds.map(() => '?').join(',');

  const polygons = db
    .prepare(`SELECT * FROM polygons WHERE community_id IN (${ph})`)
    .all(...communityIds) as any[];

  const polygonIds = polygons.map((p: any) => p.id);

  let notes: any[] = [];
  let images: any[] = [];

  if (polygonIds.length > 0) {
    const ph2 = polygonIds.map(() => '?').join(',');
    notes = db.prepare(`SELECT * FROM notes WHERE polygon_id IN (${ph2})`).all(...polygonIds) as any[];

    const noteIds = notes.map((n: any) => n.id);
    if (noteIds.length > 0) {
      const ph3 = noteIds.map(() => '?').join(',');
      images = db
        .prepare(`SELECT * FROM image_attachments WHERE note_id IN (${ph3}) ORDER BY sort_order ASC`)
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

  return communities
    .map((c: any) => ({
      id: c.id,
      name: c.name,
      address: c.address,
      location: [c.lng, c.lat] as [number, number],
      color: c.color,
      polygons: polygonsByCommunityId.get(c.id) || [],
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    }))
    .filter((c) => c.polygons.length > 0);
}

// GET /api/public/communities — all communities with polygons (no auth)
router.get('/communities', (_req, res) => {
  try {
    const communities = db
      .prepare('SELECT * FROM communities ORDER BY created_at ASC')
      .all() as any[];

    res.json(assembleCommunities(communities));
  } catch (err: any) {
    console.error('[Public GET communities error]', err);
    res.status(500).json({ error: err.message || '获取数据失败' });
  }
});

// GET /api/public/communities/search?keyword=xxx — search by name (no auth)
router.get('/communities/search', (req, res) => {
  try {
    const { keyword } = req.query;

    if (!keyword || typeof keyword !== 'string' || keyword.trim().length === 0) {
      res.json([]);
      return;
    }

    const trimmed = keyword.trim().slice(0, 50);
    const communities = db
      .prepare('SELECT * FROM communities WHERE name LIKE ? ORDER BY created_at ASC')
      .all(`%${trimmed}%`) as any[];

    res.json(assembleCommunities(communities));
  } catch (err: any) {
    console.error('[Public search error]', err);
    res.status(500).json({ error: err.message || '搜索失败' });
  }
});

// POST /api/public/poi/search-in-bounds — POI search within bounds (no auth)
router.post('/poi/search-in-bounds', async (req, res) => {
  const { bounds, keywords, types, pageIndex, pageSize } = req.body;

  if (!bounds || bounds.minLng === undefined) {
    res.status(400).json({ error: '缺少搜索范围参数' });
    return;
  }

  try {
    const data = await searchInBounds(
      keywords || '住宅区',
      types || '120000',
      bounds,
      pageIndex || 1,
      pageSize || 50
    );

    if (data.status !== '1') {
      res.status(502).json({ error: '高德API请求失败', detail: data.info });
      return;
    }

    const pois = (data.pois || []).map((poi: any) => {
      const [lng, lat] = (poi.location || '0,0').split(',').map(Number);
      return {
        name: poi.name,
        address: poi.address || '',
        location: [lng, lat],
      };
    });

    res.json({ pois, count: Number(data.count) || 0 });
  } catch (err: any) {
    console.error('[Public POI bounds search error]', err.message);
    res.status(500).json({ error: 'POI范围搜索失败' });
  }
});

export default router;
