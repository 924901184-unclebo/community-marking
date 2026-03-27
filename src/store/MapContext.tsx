import {
  createContext,
  useContext,
  useReducer,
  useCallback,
  type ReactNode,
} from 'react';
import type { DrawingMode, MapState } from '@/types/community.types';

type MapAction =
  | { type: 'SET_LOADED' }
  | { type: 'START_DRAWING'; payload: string }
  | { type: 'START_EDITING'; payload: { communityId: string; polygonId: string } }
  | { type: 'FINISH' }
  | { type: 'SELECT_COMMUNITY'; payload: string }
  | { type: 'CLEAR_SELECTION' };

interface MapContextValue {
  mapState: MapState;
  setLoaded: () => void;
  startDrawing: (communityId: string) => void;
  startEditing: (communityId: string, polygonId: string) => void;
  finish: () => void;
  selectCommunity: (id: string) => void;
  clearSelection: () => void;
}

const MapContext = createContext<MapContextValue | null>(null);

const initialState: MapState = {
  isLoaded: false,
  drawingMode: 'idle' as DrawingMode,
  activeCommunityId: null,
  activePolygonId: null,
};

function mapReducer(state: MapState, action: MapAction): MapState {
  switch (action.type) {
    case 'SET_LOADED':
      return { ...state, isLoaded: true };
    case 'START_DRAWING':
      return {
        ...state,
        drawingMode: 'drawing',
        activeCommunityId: action.payload,
        activePolygonId: null,
      };
    case 'START_EDITING':
      return {
        ...state,
        drawingMode: 'editing',
        activeCommunityId: action.payload.communityId,
        activePolygonId: action.payload.polygonId,
      };
    case 'FINISH':
      return { ...state, drawingMode: 'idle', activePolygonId: null };
    case 'SELECT_COMMUNITY':
      return {
        ...state,
        activeCommunityId: action.payload,
        activePolygonId: null,
        drawingMode: 'idle',
      };
    case 'CLEAR_SELECTION':
      return {
        ...state,
        activeCommunityId: null,
        activePolygonId: null,
        drawingMode: 'idle',
      };
    default:
      return state;
  }
}

export function MapProvider({ children }: { children: ReactNode }) {
  const [mapState, dispatch] = useReducer(mapReducer, initialState);

  const setLoaded = useCallback(() => dispatch({ type: 'SET_LOADED' }), []);
  const startDrawing = useCallback(
    (communityId: string) =>
      dispatch({ type: 'START_DRAWING', payload: communityId }),
    []
  );
  const startEditing = useCallback(
    (communityId: string, polygonId: string) =>
      dispatch({ type: 'START_EDITING', payload: { communityId, polygonId } }),
    []
  );
  const finish = useCallback(() => dispatch({ type: 'FINISH' }), []);
  const selectCommunity = useCallback(
    (id: string) => dispatch({ type: 'SELECT_COMMUNITY', payload: id }),
    []
  );
  const clearSelection = useCallback(
    () => dispatch({ type: 'CLEAR_SELECTION' }),
    []
  );

  return (
    <MapContext.Provider
      value={{
        mapState,
        setLoaded,
        startDrawing,
        startEditing,
        finish,
        selectCommunity,
        clearSelection,
      }}
    >
      {children}
    </MapContext.Provider>
  );
}

export function useMapState(): MapContextValue {
  const ctx = useContext(MapContext);
  if (!ctx) {
    throw new Error('useMapState must be used within MapProvider');
  }
  return ctx;
}
