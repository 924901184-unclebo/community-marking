import { Router } from 'express';
import { authMiddleware, type AuthRequest } from '../middleware/auth.js';
import { autocomplete, searchInBounds, cleanExpiredCache } from '../services/amapService.js';

const router = Router();
router.use(authMiddleware);

// GET /api/poi/autocomplete?keyword=xxx&city=xxx
router.get('/autocomplete', async (req: AuthRequest, res) => {
  const { keyword, city } = req.query;

  if (!keyword || typeof keyword !== 'string') {
    res.status(400).json({ error: '缺少搜索关键词' });
    return;
  }

  try {
    const data = await autocomplete(keyword, city as string | undefined);

    if (data.status !== '1') {
      res.status(502).json({ error: '高德API请求失败', detail: data.info });
      return;
    }

    // Transform to match frontend POIResult format
    const results = (data.tips || [])
      .filter((tip: any) => tip.location && typeof tip.location === 'string' && tip.location.includes(','))
      .map((tip: any) => {
        const [lng, lat] = tip.location.split(',').map(Number);
        return {
          name: tip.name,
          address: tip.address || '',
          location: [lng, lat],
          id: tip.id,
        };
      });

    res.json(results);
  } catch (err: any) {
    console.error('[POI autocomplete error]', err.message);
    res.status(500).json({ error: 'POI搜索失败' });
  }
});

// POST /api/poi/search-in-bounds
router.post('/search-in-bounds', async (req: AuthRequest, res) => {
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

    res.json({
      pois,
      count: Number(data.count) || 0,
    });
  } catch (err: any) {
    console.error('[POI bounds search error]', err.message);
    res.status(500).json({ error: 'POI范围搜索失败' });
  }
});

// POST /api/poi/clean-cache — manual cache cleanup (optional admin use)
router.post('/clean-cache', (_req: AuthRequest, res) => {
  const removed = cleanExpiredCache();
  res.json({ removed });
});

export default router;
