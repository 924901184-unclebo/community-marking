import type { CommunityNote } from '@/types/community.types';

/** Compute the centroid of a polygon path */
export function getPolygonCenter(path: [number, number][]): [number, number] {
  if (path.length === 0) return [0, 0];
  let lngSum = 0;
  let latSum = 0;
  for (const [lng, lat] of path) {
    lngSum += lng;
    latSum += lat;
  }
  return [lngSum / path.length, latSum / path.length];
}

export function hasNoteContent(note: CommunityNote): boolean {
  return note.title.trim() !== '' || note.content.trim() !== '' || note.images.length > 0;
}

/** Build HTML content for the InfoWindow */
export function buildInfoWindowContent(communityName: string, polygonIndex: number, note: CommunityNote): string {
  let html = `<div style="max-width:320px;padding:8px 4px;background:transparent;">`;
  const titleText = note.title.trim()
    ? note.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    : `${communityName} - 区域 ${polygonIndex}`;
  html += `<div style="font-weight:600;font-size:14px;margin-bottom:6px;color:#E8EAED;">${titleText}</div>`;
  if (note.content.trim()) {
    const escaped = note.content.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>');
    html += `<div style="font-size:13px;color:#8B9DC3;margin-bottom:8px;line-height:1.5;word-break:break-all;">${escaped}</div>`;
  }
  if (note.images.length > 0) {
    html += `<div style="display:flex;flex-wrap:wrap;gap:4px;">`;
    for (const img of note.images) {
      html += `<img src="${img.base64}" style="width:60px;height:60px;object-fit:cover;border-radius:4px;border:1px solid #1e3a5f;" />`;
    }
    html += `</div>`;
  }
  html += `</div>`;
  return html;
}

export const NOTE_MARKER_HTML = `<div style="
  width:24px;height:24px;
  background:rgba(13,31,60,0.9);
  border:2px solid #00E676;
  border-radius:50%;
  display:flex;align-items:center;justify-content:center;
  box-shadow:0 0 10px rgba(0,230,118,0.4), 0 2px 6px rgba(0,0,0,0.3);
  cursor:pointer;
  font-size:13px;
">&#128221;</div>`;
