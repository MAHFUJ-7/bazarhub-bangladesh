/**
 * Location API Client - Frontend location services
 */

import api from './api';

export interface LocationData {
  latitude: number | null;
  longitude: number | null;
  locationName: string | null;
  district: string | null;
  division: string | null;
  privacy: string;
}

export interface NearbyStore {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  banner: string | null;
  logo: string | null;
  latitude: number | null;
  longitude: number | null;
  serviceRadiusKm: number;
  sellingScope: string;
  locationName: string | null;
  averageRating: number;
  totalReviews: number;
  followers: number;
  distance: number;
  isInServiceArea: boolean;
  estimatedDeliveryTime: string;
  owner: {
    profile: {
      fullName: string;
      locationPrivacy: string;
    };
    trustScore: {
      totalScore: number;
      level: string;
    } | null;
  };
}

export interface NearbyProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  discountPrice: number | null;
  discountPercent: number;
  images: string[];
  condition: string;
  stock: number;
  viewCount: number;
  soldCount: number;
  distance: number;
  deliverySpeed: 'FAST' | 'MEDIUM' | 'SLOW';
  estimatedDeliveryTime: string;
  store: {
    id: string;
    name: string;
    slug: string;
    isVerified: boolean;
    distance: number;
    owner: {
      profile: {
        fullName: string;
        locationPrivacy: string;
      };
      trustScore: {
        totalScore: number;
        level: string;
      } | null;
    };
  };
  category: {
    name: string;
    slug: string;
  };
}

export interface ShippingCalculation {
  distanceKm: number;
  deliverySpeed: 'FAST' | 'MEDIUM' | 'SLOW';
  estimatedDelivery: string;
  shippingCost: number;
  currency: string;
}

export interface LocalMarketData {
  nearbyStores: {
    count: number;
    items: NearbyStore[];
  };
  nearbyProducts: {
    count: number;
    items: NearbyProduct[];
  };
  trending: {
    count: number;
    items: NearbyProduct[];
  };
  searchCenter: {
    latitude: number;
    longitude: number;
    radiusKm: number;
  };
}

/**
 * Update user's current location
 */
export const updateLocation = async (data: {
  latitude?: number;
  longitude?: number;
  locationName?: string;
  district?: string;
  division?: string;
  upazila?: string;
  privacy?: 'EXACT' | 'APPROXIMATE' | 'HIDDEN';
}): Promise<{ success: boolean; message: string; data: LocationData }> => {
  const response = await api.post('/location/update', data);
  return response.data;
};

/**
 * Get current user's location
 */
export const getMyLocation = async (): Promise<{
  success: boolean;
  data: LocationData;
}> => {
  const response = await api.get('/location/me');
  return response.data;
};

/**
 * Find nearby stores
 */
export const findNearbyStores = async (params: {
  lat: number;
  lon: number;
  radius?: number;
  limit?: number;
  sellingScope?: string;
}): Promise<{ success: boolean; count: number; data: NearbyStore[] }> => {
  const response = await api.get('/location/stores/nearby', { params });
  return response.data;
};

/**
 * Find nearby products
 */
export const findNearbyProducts = async (params: {
  lat: number;
  lon: number;
  radius?: number;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  condition?: string;
  verifiedSeller?: boolean;
  minTrustScore?: number;
  limit?: number;
}): Promise<{ success: boolean; count: number; data: NearbyProduct[] }> => {
  const response = await api.get('/location/products/nearby', { params });
  return response.data;
};

/**
 * Search with location boost
 */
export const searchWithLocation = async (params: {
  q: string;
  lat: number;
  lon: number;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  limit?: number;
}): Promise<{ success: boolean; count: number; data: NearbyProduct[] }> => {
  const response = await api.get('/location/search', { params });
  return response.data;
};

/**
 * Get trending products in area
 */
export const getTrendingInArea = async (params: {
  lat: number;
  lon: number;
  radius?: number;
  limit?: number;
}): Promise<{ success: boolean; count: number; data: NearbyProduct[] }> => {
  const response = await api.get('/location/trending', { params });
  return response.data;
};

/**
 * Calculate shipping cost
 */
export const calculateShipping = async (data: {
  fromLat: number;
  fromLon: number;
  toLat: number;
  toLon: number;
  weight?: number;
}): Promise<{ success: boolean; data: ShippingCalculation }> => {
  const response = await api.post('/location/shipping/calculate', data);
  return response.data;
};

/**
 * Get local market data
 */
export const getLocalMarket = async (params: {
  lat: number;
  lon: number;
  radius?: number;
}): Promise<{ success: boolean; data: LocalMarketData }> => {
  const response = await api.get('/location/local-market', { params });
  return response.data;
};

/**
 * Get user's geolocation from browser
 */
export const getBrowserGeolocation = (): Promise<{
  latitude: number;
  longitude: number;
  accuracy: number;
}> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        reject(new Error(error.message));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000, // 5 minutes
      }
    );
  });
};

/**
 * Calculate distance between two points (client-side utility)
 */
export const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371; // Earth's radius in kilometers

  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return Math.round(distance * 100) / 100;
};

/**
 * Format distance for display
 */
export const formatDistance = (distanceKm: number): string => {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
};

/**
 * Get delivery speed label
 */
export const getDeliverySpeedLabel = (
  speed: 'FAST' | 'MEDIUM' | 'SLOW'
): string => {
  switch (speed) {
    case 'FAST':
      return 'Fast Delivery';
    case 'MEDIUM':
      return 'Standard Delivery';
    case 'SLOW':
      return 'Economy Delivery';
    default:
      return 'Delivery';
  }
};

export default {
  updateLocation,
  getMyLocation,
  findNearbyStores,
  findNearbyProducts,
  searchWithLocation,
  getTrendingInArea,
  calculateShipping,
  getLocalMarket,
  getBrowserGeolocation,
  calculateDistance,
  formatDistance,
  getDeliverySpeedLabel,
};
