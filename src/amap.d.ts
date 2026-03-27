declare namespace AMap {
  class Map {
    constructor(container: string | HTMLElement, opts?: MapOptions);
    setZoomAndCenter(zoom: number, center: [number, number] | LngLat, animate?: boolean): void;
    setZoom(zoom: number): void;
    getZoom(): number;
    setCenter(center: [number, number] | LngLat): void;
    getCenter(): LngLat;
    add(overlay: any): void;
    remove(overlay: any): void;
    clearMap(): void;
    on(event: string, handler: (...args: any[]) => void): void;
    off(event: string, handler: (...args: any[]) => void): void;
    getBounds(): Bounds;
    getContainer(): HTMLElement;
  }

  interface MapOptions {
    zoom?: number;
    center?: [number, number] | LngLat;
    mapStyle?: string;
    viewMode?: string;
  }

  class LngLat {
    constructor(lng: number, lat: number);
    getLng(): number;
    getLat(): number;
    toString(): string;
  }

  class Pixel {
    constructor(x: number, y: number);
  }

  class Bounds {
    constructor(
      southWest: LngLat | [number, number],
      northEast: LngLat | [number, number]
    );
    getSouthWest(): LngLat;
    getNorthEast(): LngLat;
    getCenter(): LngLat;
    contains(point: LngLat): boolean;
  }

  class Polygon {
    constructor(opts?: PolygonOptions);
    setPath(path: [number, number][] | LngLat[]): void;
    getPath(): LngLat[] | undefined;
    setOptions(opts: Partial<PolygonOptions>): void;
    getExtData(): any;
    setExtData(data: any): void;
    getBounds(): Bounds;
    on(event: string, handler: (...args: any[]) => void): void;
    off(event: string, handler: (...args: any[]) => void): void;
    show(): void;
    hide(): void;
  }

  interface PolygonOptions {
    path?: [number, number][] | LngLat[];
    fillColor?: string;
    fillOpacity?: number;
    strokeColor?: string;
    strokeWeight?: number;
    strokeOpacity?: number;
    cursor?: string;
    extData?: any;
  }

  class Marker {
    constructor(opts?: MarkerOptions);
    setPosition(position: [number, number] | LngLat): void;
    getPosition(): LngLat | undefined;
    setContent(content: string | HTMLElement): void;
    setExtData(data: any): void;
    getExtData(): any;
    on(event: string, handler: (...args: any[]) => void): void;
    off(event: string, handler: (...args: any[]) => void): void;
    show(): void;
    hide(): void;
  }

  interface MarkerOptions {
    position?: [number, number] | LngLat;
    content?: string | HTMLElement;
    anchor?: string;
    zIndex?: number;
    cursor?: string;
    extData?: any;
  }

  class InfoWindow {
    constructor(opts?: InfoWindowOptions);
    setContent(content: string | HTMLElement): void;
    open(map: Map, position: [number, number] | LngLat): void;
    close(): void;
  }

  interface InfoWindowOptions {
    isCustom?: boolean;
    offset?: Pixel;
    content?: string | HTMLElement;
  }

  class MouseTool {
    constructor(map: Map);
    polygon(opts?: Partial<PolygonOptions>): void;
    close(clear?: boolean): void;
    on(event: string, handler: (...args: any[]) => void): void;
    off(event: string, handler: (...args: any[]) => void): void;
  }

  class PolygonEditor {
    constructor(map: Map, polygon: Polygon);
    open(): void;
    close(): void;
    on(event: string, handler: (...args: any[]) => void): void;
    off(event: string, handler: (...args: any[]) => void): void;
  }

  class ContextMenu {
    constructor(opts?: ContextMenuOptions);
    addItem(text: string, handler: () => void, index?: number): void;
    removeItem(text: string): void;
    clearItems(): void;
    open(map: Map, position: [number, number] | LngLat): void;
    close(): void;
  }

  interface ContextMenuOptions {
    isCustom?: boolean;
  }

  class AutoComplete {
    constructor(opts?: AutoCompleteOptions);
    search(keyword: string, callback: (status: string, result: any) => void): void;
  }

  interface AutoCompleteOptions {
    city?: string;
    input?: string;
    type?: string;
  }

  class PlaceSearch {
    constructor(opts?: PlaceSearchOptions);
    search(keyword: string, callback: (status: string, result: any) => void): void;
    searchInBounds(keyword: string, bounds: Bounds, callback: (status: string, result: any) => void): void;
    setPageIndex(pageIndex: number): void;
  }

  interface PlaceSearchOptions {
    type?: string;
    pageSize?: number;
    pageIndex?: number;
    city?: string;
  }

  namespace GeometryUtil {
    function isPointInRing(point: LngLat, ring: LngLat[]): boolean;
  }
}
