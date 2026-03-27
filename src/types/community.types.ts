export interface PolygonArea {
  id: string;
  communityId: string;
  path: [number, number][];
  note: CommunityNote;
  createdAt: string;
}

export interface ImageAttachment {
  id: string;
  name: string;
  base64: string;
  size: number;
}

export interface CommunityNote {
  title: string;
  content: string;
  images: ImageAttachment[];
  updatedAt: string;
}

export interface Community {
  id: string;
  name: string;
  address: string;
  location: [number, number];
  color: string;
  polygons: PolygonArea[];
  createdAt: string;
  updatedAt: string;
}

export type DrawingMode = 'idle' | 'drawing' | 'editing';

export interface MapState {
  isLoaded: boolean;
  drawingMode: DrawingMode;
  activeCommunityId: string | null;
  activePolygonId: string | null;
}
