/**
 * Location Hook - React hook for location-based features
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import locationApi, {
  LocationData,
  NearbyStore,
  NearbyProduct,
  LocalMarketData,
} from '@/lib/location';

interface UseLocationReturn {
  // Current location
  currentLocation: LocationData | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  updateLocation: (data: Partial<LocationData>) => Promise<void>;
  detectLocation: () => Promise<void>;
  refreshLocation: () => Promise<void>;

  // Nearby data
  nearbyStores: NearbyStore[];
  nearbyProducts: NearbyProduct[];
  trendingProducts: NearbyProduct[];
  localMarket: LocalMarketData | null;

  // Search
  searchNearby: (query: string, options?: SearchOptions) => Promise<NearbyProduct[]>;
  loadNearbyStores: (radius?: number) => Promise<void>;
  loadNearbyProducts: (options?: ProductSearchOptions) => Promise<void>;
  loadTrending: (radius?: number) => Promise<void>;
  loadLocalMarket: (radius?: number) => Promise<void>;

  // Utilities
  calculateDistance: (lat: number, lon: number) => number;
  formatDistance: (distanceKm: number) => string;
}

interface SearchOptions {
  radius?: number;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  limit?: number;
}

interface ProductSearchOptions extends SearchOptions {
  condition?: string;
  verifiedSeller?: boolean;
  minTrustScore?: number;
}

const DEFAULT_RADIUS = 10; // km

export function useLocation(): UseLocationReturn {
  const [currentLocation, setCurrentLocation] = useState<LocationData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [nearbyStores, setNearbyStores] = useState<NearbyStore[]>([]);
  const [nearbyProducts, setNearbyProducts] = useState<NearbyProduct[]>([]);
  const [trendingProducts, setTrendingProducts] = useState<NearbyProduct[]>([]);
  const [localMarket, setLocalMarket] = useState<LocalMarketData | null>(null);

  // Load user's saved location on mount
  useEffect(() => {
    loadSavedLocation();
  }, []);

  const loadSavedLocation = async () => {
    try {
      const response = await locationApi.getMyLocation();
      if (response.success) {
        setCurrentLocation(response.data);
      }
    } catch (err) {
      // Location not set or error - that's okay
      console.log('No saved location found');
    }
  };

  const detectLocation = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Get browser geolocation
      const geo = await locationApi.getBrowserGeolocation();

      // Update backend with detected location
      const response = await locationApi.updateLocation({
        latitude: geo.latitude,
        longitude: geo.longitude,
        privacy: 'EXACT',
      });

      if (response.success) {
        setCurrentLocation(response.data);
        // Cache in session storage for quick access
        sessionStorage.setItem(
          'userLocation',
          JSON.stringify({
            latitude: geo.latitude,
            longitude: geo.longitude,
          })
        );
      }
    } catch (err: any) {
      setError(err.message || 'Failed to detect location');
    } finally {
      setIsLoading(false);
    }
  };

  const updateLocationAction = async (data: Partial<LocationData>) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await locationApi.updateLocation(data);
      if (response.success) {
        setCurrentLocation(response.data);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to update location');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const refreshLocation = async () => {
    await loadSavedLocation();
  };

  const searchNearby = async (
    query: string,
    options?: SearchOptions
  ): Promise<NearbyProduct[]> => {
    if (!currentLocation?.latitude || !currentLocation?.longitude) {
      throw new Error('Location required for search');
    }

    setIsLoading(true);
    try {
      const response = await locationApi.searchWithLocation({
        q: query,
        lat: currentLocation.latitude,
        lon: currentLocation.longitude,
        ...options,
      });

      return response.data;
    } finally {
      setIsLoading(false);
    }
  };

  const loadNearbyStores = async (radius: number = DEFAULT_RADIUS) => {
    if (!currentLocation?.latitude || !currentLocation?.longitude) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await locationApi.findNearbyStores({
        lat: currentLocation.latitude,
        lon: currentLocation.longitude,
        radius,
      });
      setNearbyStores(response.data);
    } finally {
      setIsLoading(false);
    }
  };

  const loadNearbyProducts = async (options?: ProductSearchOptions) => {
    if (!currentLocation?.latitude || !currentLocation?.longitude) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await locationApi.findNearbyProducts({
        lat: currentLocation.latitude,
        lon: currentLocation.longitude,
        radius: options?.radius || DEFAULT_RADIUS,
        ...options,
      });
      setNearbyProducts(response.data);
    } finally {
      setIsLoading(false);
    }
  };

  const loadTrending = async (radius: number = DEFAULT_RADIUS) => {
    if (!currentLocation?.latitude || !currentLocation?.longitude) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await locationApi.getTrendingInArea({
        lat: currentLocation.latitude,
        lon: currentLocation.longitude,
        radius,
      });
      setTrendingProducts(response.data);
    } finally {
      setIsLoading(false);
    }
  };

  const loadLocalMarket = async (radius: number = DEFAULT_RADIUS) => {
    if (!currentLocation?.latitude || !currentLocation?.longitude) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await locationApi.getLocalMarket({
        lat: currentLocation.latitude,
        lon: currentLocation.longitude,
        radius,
      });
      setLocalMarket(response.data);
    } finally {
      setIsLoading(false);
    }
  };

  const calculateDistance = useCallback(
    (lat: number, lon: number): number => {
      if (!currentLocation?.latitude || !currentLocation?.longitude) {
        return 0;
      }
      return locationApi.calculateDistance(
        currentLocation.latitude,
        currentLocation.longitude,
        lat,
        lon
      );
    },
    [currentLocation]
  );

  const formatDistance = useCallback((distanceKm: number): string => {
    return locationApi.formatDistance(distanceKm);
  }, []);

  return {
    currentLocation,
    isLoading,
    error,
    updateLocation: updateLocationAction,
    detectLocation,
    refreshLocation,
    nearbyStores,
    nearbyProducts,
    trendingProducts,
    localMarket,
    searchNearby,
    loadNearbyStores,
    loadNearbyProducts,
    loadTrending,
    loadLocalMarket,
    calculateDistance,
    formatDistance,
  };
}

export default useLocation;
