import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Location, Route, Decision, BusArrival, SubwayArrival, Stop, Favorite } from '../types';

// --- Types from SettingsStore ---
export type MapType = 'standard' | 'satellite' | 'hybrid';

export interface SearchHistoryItem {
  id: string;
  from: string;
  to: string;
  timestamp: number;
}

// --- Types from UserStateStore ---
export type WalkingSpeedProfile = 'SLOW' | 'NORMAL' | 'FAST' | 'CUSTOM';

const SPEED_MAP = {
  SLOW: 0.8,   // m/s
  NORMAL: 1.2, // m/s
  FAST: 1.5,   // m/s
};

interface AppState {
  // --- User State ---
  userLocation: Location | null;
  route: Route | null;
  isTracking: boolean;
  targetStop: Stop | null;
  isNavigating: boolean;

  // --- User Profile & Gamification (Merged from UserStateStore) ---
  walkingSpeedProfile: WalkingSpeedProfile;
  customWalkingSpeed: number; // m/s
  totalTimeSavedMinutes: number;

  // --- Transit Info ---
  busArrivals: Record<string, BusArrival[]>;
  subwayArrivals: Record<string, SubwayArrival[]>;

  // --- Notifications ---
  currentDecision: Decision | null;
  lastNotification: Decision | null;
  notificationHistory: Decision[];

  // --- Settings & Persisted Data (Merged) ---
  mapType: MapType;
  hapticsEnabled: boolean;
  darkMode: boolean;
  batterySaverMode: boolean;
  userSpeed: number | null; // Legacy field, keeping for compatibility or migration

  favorites: Favorite[];
  searchHistory: SearchHistoryItem[];

  // --- Actions ---
  setUserLocation: (location: Location) => void;
  setRoute: (route: Route | null) => void;
  setIsTracking: (tracking: boolean) => void;
  setTargetStop: (stop: Stop | null) => void;
  setIsNavigating: (navigating: boolean) => void;
  setBusArrivals: (stopId: string, arrivals: BusArrival[]) => void;
  setSubwayArrivals: (stationName: string, arrivals: SubwayArrival[]) => void;
  setCurrentDecision: (decision: Decision | null) => void;
  addNotification: (notification: Decision) => void;
  clearNotifications: () => void;

  // User Profile Actions
  setWalkingSpeedProfile: (profile: WalkingSpeedProfile) => void;
  setCustomUserSpeed: (speed: number) => void; // Renamed to avoid conflict with legacy setUserSpeed
  addTimeSaved: (minutes: number) => void;
  getWalkingSpeed: () => number;

  // Settings Actions
  setMapType: (type: MapType) => void;
  setHapticsEnabled: (enabled: boolean) => void;
  setDarkMode: (enabled: boolean) => void;
  setBatterySaverMode: (enabled: boolean) => void;
  setUserSpeed: (speed: number | null) => void; // Legacy

  // Data Actions
  addFavorite: (favorite: Omit<Favorite, 'id' | 'createdAt'>) => void;
  removeFavorite: (id: string) => void;

  // Search History Actions
  addSearchHistory: (from: string, to: string) => void;
  removeSearchHistory: (id: string) => void;
  clearSearchHistory: () => void;

  // Legacy load actions compatibility (noop as persist handles it)
  loadFavorites: () => Promise<void>;
  loadSearchHistory: () => Promise<void>;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Initial State
      userLocation: null,
      route: null,
      isTracking: false,
      targetStop: null,
      isNavigating: false,
      busArrivals: {},
      subwayArrivals: {},
      currentDecision: null,
      lastNotification: null,
      notificationHistory: [],

      // User Profile Initial State
      walkingSpeedProfile: 'NORMAL',
      customWalkingSpeed: 1.2,
      totalTimeSavedMinutes: 0,

      // Settings Initial State
      mapType: 'standard',
      hapticsEnabled: true,
      darkMode: false,
      batterySaverMode: false,
      userSpeed: null,
      favorites: [],
      searchHistory: [],

      // Actions
      setUserLocation: (location) => set({ userLocation: location }),
      setRoute: (route) => set({ route }),
      setIsTracking: (tracking) => set({ isTracking: tracking }),
      setTargetStop: (stop) => set({ targetStop: stop }),
      setIsNavigating: (navigating) => set({ isNavigating: navigating }),

      setBusArrivals: (stopId, arrivals) =>
        set((state) => ({
          busArrivals: { ...state.busArrivals, [stopId]: arrivals },
        })),

      setSubwayArrivals: (stationName, arrivals) =>
        set((state) => ({
          subwayArrivals: { ...state.subwayArrivals, [stationName]: arrivals },
        })),

      setCurrentDecision: (decision) => set({ currentDecision: decision }),

      addNotification: (notification) =>
        set((state) => ({
          lastNotification: notification,
          notificationHistory: [...state.notificationHistory, notification].slice(-50),
        })),

      clearNotifications: () =>
        set({ notificationHistory: [], lastNotification: null }),

      // User Profile Actions
      setWalkingSpeedProfile: (profile) => set({ walkingSpeedProfile: profile }),
      setCustomUserSpeed: (speed) => set({ customWalkingSpeed: speed, walkingSpeedProfile: 'CUSTOM' }),
      addTimeSaved: (minutes) => set((state) => ({ totalTimeSavedMinutes: state.totalTimeSavedMinutes + minutes })),
      getWalkingSpeed: () => {
        const { walkingSpeedProfile, customWalkingSpeed } = get();
        if (walkingSpeedProfile === 'CUSTOM') return customWalkingSpeed;
        return SPEED_MAP[walkingSpeedProfile];
      },

      // Settings Actions
      setMapType: (mapType) => set({ mapType }),
      setHapticsEnabled: (hapticsEnabled) => set({ hapticsEnabled }),
      setDarkMode: (darkMode) => set({ darkMode }),
      setBatterySaverMode: (batterySaverMode) => set({ batterySaverMode }),
      setUserSpeed: (userSpeed) => set({ userSpeed }),

      // Data Actions
      addFavorite: (favorite) =>
        set((state) => ({
          favorites: [
            ...state.favorites,
            {
              ...favorite,
              id: `fav_${Date.now()}`,
              createdAt: Date.now(),
            },
          ].sort((a, b) => b.createdAt - a.createdAt),
        })),

      removeFavorite: (id) =>
        set((state) => ({
          favorites: state.favorites.filter((f) => f.id !== id),
        })),

      addSearchHistory: (from, to) =>
        set((state) => {
          // Filter out exact duplicates of 'to' to bring it to top
          const filtered = state.searchHistory.filter(item => item.to !== to);

          const newItem: SearchHistoryItem = {
            id: Date.now().toString(),
            from,
            to,
            timestamp: Date.now(),
          };

          return {
            searchHistory: [newItem, ...filtered].slice(0, 10)
          };
        }),

      removeSearchHistory: (id) =>
        set((state) => ({
          searchHistory: state.searchHistory.filter((item) => item.id !== id),
        })),

      clearSearchHistory: () => set({ searchHistory: [] }),

      // Legacy noops
      loadFavorites: async () => { },
      loadSearchHistory: async () => { },
    }),
    {
      name: 'pace-storage', // Unified storage name
      storage: createJSONStorage(() => AsyncStorage),
      // Only persist specific fields
      partialize: (state) => ({
        mapType: state.mapType,
        hapticsEnabled: state.hapticsEnabled,
        darkMode: state.darkMode,
        batterySaverMode: state.batterySaverMode,
        userSpeed: state.userSpeed,
        favorites: state.favorites,
        searchHistory: state.searchHistory,
        walkingSpeedProfile: state.walkingSpeedProfile,
        customWalkingSpeed: state.customWalkingSpeed,
        totalTimeSavedMinutes: state.totalTimeSavedMinutes,
      }),
    }
  )
);
