import db from '../db/connection.js';

const AMAP_WEB_KEY = process.env.AMAP_WEB_KEY || '';
const AMAP_BASE = 'https://restapi.amap.com/v3';

// Cache TTLs
const AUTOCOMPLETE_TTL_DAYS = 7;
const BOUNDS_SEARCH_TTL_DAYS = 3;

function getCacheKey(type: string, params: Record<string, string>): string {
  const sorted = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&');
  return `${type}:${sorted}`;
}

function getFromCache(cacheKey: string): string | null {
  const now = new Date().toISOString();
  const row = db
    .prepare('SELECT response_data FROM poi_cache WHERE cache_key = ? AND expires_at > ?')
    .get(cacheKey, now) as any;
  return row ? row.response_data : null;
}

function setCache(cacheKey: string, cacheType: string, data: string, ttlDays: number): void {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000).toISOString();
  db.prepare(
    `INSERT OR REPLACE INTO poi_cache (cache_key, cache_type, response_data, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(cacheKey, cacheType, data, now.toISOString(), expiresAt);
}

/** Autocomplete search (proxies AMap inputtips API) */
export async function autocomplete(keyword: string, city?: string): Promise<any> {
  const params: Record<string, string> = { keywords: keyword };
  if (city) params.city = city;

  const cacheKey = getCacheKey('autocomplete', params);
  const cached = getFromCache(cacheKey);
  if (cached) return JSON.parse(cached);

  const url = new URL(`${AMAP_BASE}/assistant/inputtips`);
  url.searchParams.set('key', AMAP_WEB_KEY);
  url.searchParams.set('keywords', keyword);
  if (city) url.searchParams.set('city', city);
  url.searchParams.set('datatype', 'all');

  const resp = await fetch(url.toString());
  const data = await resp.json() as any;

  if (data.status === '1') {
    setCache(cacheKey, 'autocomplete', JSON.stringify(data), AUTOCOMPLETE_TTL_DAYS);
  }

  return data;
}

/** Place search in bounds (proxies AMap place/text API with polygon parameter) */
export async function searchInBounds(
  keywords: string,
  types: string,
  bounds: { minLng: number; minLat: number; maxLng: number; maxLat: number },
  pageIndex: number = 1,
  pageSize: number = 50
): Promise<any> {
  const polygon = `${bounds.minLng},${bounds.minLat}|${bounds.maxLng},${bounds.maxLat}`;
  const params: Record<string, string> = {
    keywords,
    types,
    polygon,
    pageIndex: String(pageIndex),
    pageSize: String(pageSize),
  };

  const cacheKey = getCacheKey('bounds_search', params);
  const cached = getFromCache(cacheKey);
  if (cached) return JSON.parse(cached);

  const url = new URL(`${AMAP_BASE}/place/polygon`);
  url.searchParams.set('key', AMAP_WEB_KEY);
  url.searchParams.set('keywords', keywords);
  url.searchParams.set('types', types);
  url.searchParams.set('polygon', polygon);
  url.searchParams.set('offset', String(pageSize));
  url.searchParams.set('page', String(pageIndex));
  url.searchParams.set('extensions', 'base');

  const resp = await fetch(url.toString());
  const data = await resp.json() as any;

  if (data.status === '1') {
    setCache(cacheKey, 'bounds_search', JSON.stringify(data), BOUNDS_SEARCH_TTL_DAYS);
  }

  return data;
}

/** Clean up expired cache entries */
export function cleanExpiredCache(): number {
  const now = new Date().toISOString();
  const result = db.prepare('DELETE FROM poi_cache WHERE expires_at <= ?').run(now);
  return result.changes;
}
