import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  useState,
  type ReactNode,
} from 'react';
import type {
  Community,
  PolygonArea,
  CommunityNote,
} from '@/types/community.types';
import { api } from '@/utils/api';
import { useAuth } from './AuthContext';

type CommunityAction =
  | { type: 'SET'; payload: Community[] }
  | { type: 'ADD_COMMUNITY'; payload: Community }
  | { type: 'UPDATE_COMMUNITY'; payload: { id: string; name?: string; color?: string } }
  | { type: 'DELETE_COMMUNITY'; payload: string }
  | { type: 'ADD_POLYGON'; payload: { communityId: string; polygon: PolygonArea } }
  | { type: 'UPDATE_POLYGON'; payload: { communityId: string; polygonId: string; path: [number, number][] } }
  | { type: 'DELETE_POLYGON'; payload: { communityId: string; polygonId: string } }
  | { type: 'UPDATE_NOTE'; payload: { communityId: string; polygonId: string; note: CommunityNote } };

interface CommunityState {
  communities: Community[];
}

interface CommunityContextValue {
  communities: Community[];
  loading: boolean;
  addCommunity: (name: string, address: string, location: [number, number]) => Promise<Community>;
  updateCommunity: (id: string, updates: { name?: string; color?: string }) => Promise<void>;
  deleteCommunity: (id: string) => Promise<void>;
  addPolygon: (communityId: string, path: [number, number][]) => Promise<void>;
  updatePolygon: (communityId: string, polygonId: string, path: [number, number][]) => Promise<void>;
  deletePolygon: (communityId: string, polygonId: string) => Promise<void>;
  updateNote: (communityId: string, polygonId: string, note: Partial<CommunityNote>) => Promise<void>;
  getCommunity: (id: string) => Community | undefined;
}

const CommunityContext = createContext<CommunityContextValue | null>(null);

function communityReducer(state: CommunityState, action: CommunityAction): CommunityState {
  const now = new Date().toISOString();

  switch (action.type) {
    case 'SET':
      return { communities: action.payload };

    case 'ADD_COMMUNITY':
      return { communities: [...state.communities, action.payload] };

    case 'UPDATE_COMMUNITY': {
      const { id, ...updates } = action.payload;
      return {
        communities: state.communities.map((c) =>
          c.id === id ? { ...c, ...updates, updatedAt: now } : c
        ),
      };
    }

    case 'DELETE_COMMUNITY':
      return {
        communities: state.communities.filter((c) => c.id !== action.payload),
      };

    case 'ADD_POLYGON': {
      const { communityId, polygon } = action.payload;
      return {
        communities: state.communities.map((c) =>
          c.id === communityId
            ? { ...c, polygons: [...c.polygons, polygon], updatedAt: now }
            : c
        ),
      };
    }

    case 'UPDATE_POLYGON': {
      const { communityId, polygonId, path } = action.payload;
      return {
        communities: state.communities.map((c) =>
          c.id === communityId
            ? {
                ...c,
                polygons: c.polygons.map((p) =>
                  p.id === polygonId ? { ...p, path } : p
                ),
                updatedAt: now,
              }
            : c
        ),
      };
    }

    case 'DELETE_POLYGON': {
      const { communityId, polygonId } = action.payload;
      return {
        communities: state.communities.map((c) =>
          c.id === communityId
            ? {
                ...c,
                polygons: c.polygons.filter((p) => p.id !== polygonId),
                updatedAt: now,
              }
            : c
        ),
      };
    }

    case 'UPDATE_NOTE': {
      const { communityId, polygonId, note } = action.payload;
      return {
        communities: state.communities.map((c) =>
          c.id === communityId
            ? {
                ...c,
                polygons: c.polygons.map((p) =>
                  p.id === polygonId ? { ...p, note } : p
                ),
                updatedAt: now,
              }
            : c
        ),
      };
    }

    default:
      return state;
  }
}

export function CommunityProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(communityReducer, { communities: [] });
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);

  // Fetch communities from backend when user logs in
  useEffect(() => {
    if (!user) {
      dispatch({ type: 'SET', payload: [] });
      setLoading(false);
      return;
    }

    setLoading(true);
    api
      .get<Community[]>('/api/communities')
      .then((data) => {
        dispatch({ type: 'SET', payload: data });
      })
      .catch((err) => {
        console.error('Failed to load communities:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [user]);

  const addCommunity = useCallback(
    async (name: string, address: string, location: [number, number]): Promise<Community> => {
      const community = await api.post<Community>('/api/communities', {
        name,
        address,
        location,
      });
      dispatch({ type: 'ADD_COMMUNITY', payload: community });
      return community;
    },
    []
  );

  const updateCommunity = useCallback(
    async (id: string, updates: { name?: string; color?: string }) => {
      await api.put(`/api/communities/${id}`, updates);
      dispatch({ type: 'UPDATE_COMMUNITY', payload: { id, ...updates } });
    },
    []
  );

  const deleteCommunity = useCallback(async (id: string) => {
    await api.delete(`/api/communities/${id}`);
    dispatch({ type: 'DELETE_COMMUNITY', payload: id });
  }, []);

  const addPolygon = useCallback(
    async (communityId: string, path: [number, number][]) => {
      const polygon = await api.post<PolygonArea>('/api/polygons', {
        communityId,
        path,
      });
      dispatch({ type: 'ADD_POLYGON', payload: { communityId, polygon } });
    },
    []
  );

  const updatePolygon = useCallback(
    async (communityId: string, polygonId: string, path: [number, number][]) => {
      await api.put(`/api/polygons/${polygonId}`, { path });
      dispatch({
        type: 'UPDATE_POLYGON',
        payload: { communityId, polygonId, path },
      });
    },
    []
  );

  const deletePolygon = useCallback(
    async (communityId: string, polygonId: string) => {
      await api.delete(`/api/polygons/${polygonId}`);
      dispatch({
        type: 'DELETE_POLYGON',
        payload: { communityId, polygonId },
      });
    },
    []
  );

  const updateNote = useCallback(
    async (communityId: string, polygonId: string, noteUpdates: Partial<CommunityNote>) => {
      const note = await api.put<CommunityNote>(`/api/polygons/${polygonId}/note`, noteUpdates);
      dispatch({ type: 'UPDATE_NOTE', payload: { communityId, polygonId, note } });
    },
    []
  );

  const getCommunity = useCallback(
    (id: string) => state.communities.find((c) => c.id === id),
    [state.communities]
  );

  return (
    <CommunityContext.Provider
      value={{
        communities: state.communities,
        loading,
        addCommunity,
        updateCommunity,
        deleteCommunity,
        addPolygon,
        updatePolygon,
        deletePolygon,
        updateNote,
        getCommunity,
      }}
    >
      {children}
    </CommunityContext.Provider>
  );
}

export function useCommunity(): CommunityContextValue {
  const ctx = useContext(CommunityContext);
  if (!ctx) {
    throw new Error('useCommunity must be used within CommunityProvider');
  }
  return ctx;
}
