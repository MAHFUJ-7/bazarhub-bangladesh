/**
 * Location Service - Geospatial calculations and queries
 * 
 * Handles distance calculations, nearby searches, and location-based filtering
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Calculate distance between two coordinates using Haversine formula
 * Returns distance in kilometers
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return Math.round(distance * 100) / 100; // Round to 2 decimal places
}

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Determine delivery speed based on distance
 */
export function getDeliverySpeed(distanceKm: number): 'FAST' | 'MEDIUM' | 'SLOW' {
  if (distanceKm <= 10) return 'FAST';
  if (distanceKm <= 50) return 'MEDIUM';
  return 'SLOW';
}

/**
 * Estimate delivery time based on distance and delivery speed
 */
export function estimateDeliveryTime(
  distanceKm: number,
  deliverySpeed: 'FAST' | 'MEDIUM' | 'SLOW'
): Date {
  const now = new Date();
  let hours: number;
  
  switch (deliverySpeed) {
    case 'FAST':
      hours = Math.max(2, Math.ceil(distanceKm / 5)); // ~5km/h for local
      break;
    case 'MEDIUM':
      hours = Math.max(24, Math.ceil(distanceKm / 2)); // ~2km/h average
      break;
    case 'SLOW':
      hours = Math.max(48, Math.ceil(distanceKm)); // ~1km/h for long distance
      break;
  }
  
  return new Date(now.getTime() + hours * 60 * 60 * 1000);
}

/**
 * Find nearby stores within a radius
 */
export async function findNearbyStores(options: {
  latitude: number;
  longitude: number;
  radiusKm: number;
  limit?: number;
  sellingScope?: string;
}): Promise<Array<any>> {
  const { latitude, longitude, radiusKm, limit = 20, sellingScope } = options;
  
  // Get all stores with location data
  const whereClause: any = {
    isActive: true,
    latitude: { not: null },
    longitude: { not: null },
  };
  
  if (sellingScope) {
    whereClause.sellingScope = sellingScope;
  }
  
  const stores = await prisma.store.findMany({
    where: whereClause,
    include: {
      owner: {
        select: {
          profile: {
            select: {
              fullName: true,
              locationPrivacy: true,
            },
          },
          trustScore: {
            select: {
              totalScore: true,
              level: true,
            },
          },
        },
      },
    },
  });
  
  // Filter by distance using Haversine formula
  const nearbyStores = stores
    .map((store) => {
      if (!store.latitude || !store.longitude) return null;
      
      const distance = calculateDistance(
        latitude,
        longitude,
        store.latitude,
        store.longitude
      );
      
      // Check if within service radius
      const effectiveRadius = store.serviceRadiusKm || 10;
      const isInServiceArea = distance <= effectiveRadius;
      
      // Check selling scope
      let isWithinScope = true;
      if (store.sellingScope === 'LOCAL' && distance > effectiveRadius) {
        isWithinScope = false;
      } else if (store.sellingScope === 'DISTRICT' && distance > 50) {
        isWithinScope = false;
      } else if (store.sellingScope === 'DIVISION' && distance > 200) {
        isWithinScope = false;
      }
      // NATIONWIDE has no distance restriction
      
      if (!isInServiceArea && !isWithinScope) return null;
      
      return {
        ...store,
        distance,
        isInServiceArea,
        estimatedDeliveryTime: estimateDeliveryTime(
          distance,
          getDeliverySpeed(distance)
        ),
      };
    })
    .filter((store): store is NonNullable<typeof store> => store !== null)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit);
  
  return nearbyStores;
}

/**
 * Find nearby products within a radius
 */
export async function findNearbyProducts(options: {
  latitude: number;
  longitude: number;
  radiusKm: number;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  condition?: string;
  verifiedSeller?: boolean;
  minTrustScore?: number;
  limit?: number;
}): Promise<Array<any>> {
  const {
    latitude,
    longitude,
    radiusKm,
    categoryId,
    minPrice,
    maxPrice,
    condition,
    verifiedSeller,
    minTrustScore,
    limit = 50,
  } = options;
  
  // Build product query
  const whereClause: any = {
    isActive: true,
    stock: { gt: 0 },
    store: {
      isActive: true,
      latitude: { not: null },
      longitude: { not: null },
    },
  };
  
  if (categoryId) {
    whereClause.categoryId = categoryId;
  }
  
  if (minPrice !== undefined || maxPrice !== undefined) {
    whereClause.price = {};
    if (minPrice !== undefined) whereClause.price.gte = minPrice;
    if (maxPrice !== undefined) whereClause.price.lte = maxPrice;
  }
  
  if (condition) {
    whereClause.condition = condition;
  }
  
  if (verifiedSeller) {
    whereClause.store.isVerified = true;
  }
  
  const products = await prisma.product.findMany({
    where: whereClause,
    include: {
      store: {
        include: {
          owner: {
            select: {
              profile: {
                select: {
                  fullName: true,
                  locationPrivacy: true,
                },
              },
              trustScore: {
                select: {
                  totalScore: true,
                  level: true,
                },
              },
            },
          },
        },
      },
      category: {
        select: {
          name: true,
          slug: true,
        },
      },
    },
  });
  
  // Filter by distance and other criteria
  const nearbyProducts = products
    .map((product) => {
      const store = product.store;
      if (!store.latitude || !store.longitude) return null;
      
      const distance = calculateDistance(
        latitude,
        longitude,
        store.latitude,
        store.longitude
      );
      
      // Check if within service radius
      const effectiveRadius = store.serviceRadiusKm || 10;
      const isInServiceArea = distance <= effectiveRadius;
      
      // Check selling scope
      let isWithinScope = true;
      if (store.sellingScope === 'LOCAL' && distance > effectiveRadius) {
        isWithinScope = false;
      } else if (store.sellingScope === 'DISTRICT' && distance > 50) {
        isWithinScope = false;
      } else if (store.sellingScope === 'DIVISION' && distance > 200) {
        isWithinScope = false;
      }
      
      if (!isInServiceArea && !isWithinScope) return null;
      
      // Check trust score if specified
      if (minTrustScore && store.owner.trustScore) {
        if (store.owner.trustScore.totalScore < minTrustScore) return null;
      }
      
      const deliverySpeed = getDeliverySpeed(distance);
      
      return {
        ...product,
        distance,
        deliverySpeed,
        estimatedDeliveryTime: estimateDeliveryTime(distance, deliverySpeed),
        store: {
          ...store,
          distance,
        },
      };
    })
    .filter((product): product is NonNullable<typeof product> => product !== null)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit);
  
  return nearbyProducts;
}

/**
 * Get user's location with privacy handling
 */
export async function getUserLocation(userId: string): Promise<{
  latitude: number | null;
  longitude: number | null;
  locationName: string | null;
  district: string | null;
  division: string | null;
  privacy: string;
} | null> {
  const profile = await prisma.profile.findUnique({
    where: { userId },
    select: {
      latitude: true,
      longitude: true,
      locationName: true,
      district: true,
      division: true,
      locationPrivacy: true,
    },
  });
  
  if (!profile) return null;
  
  // Apply privacy settings
  if (profile.locationPrivacy === 'HIDDEN') {
    return {
      latitude: null,
      longitude: null,
      locationName: profile.district || null,
      district: profile.district || null,
      division: profile.division || null,
      privacy: profile.locationPrivacy,
    };
  }
  
  if (profile.locationPrivacy === 'APPROXIMATE') {
    // Return only city-level accuracy (add random offset)
    const approximateLat = profile.latitude
      ? profile.latitude + (Math.random() - 0.5) * 0.1
      : null;
    const approximateLon = profile.longitude
      ? profile.longitude + (Math.random() - 0.5) * 0.1
      : null;
    
    return {
      latitude: approximateLat,
      longitude: approximateLon,
      locationName: profile.locationName || profile.district || null,
      district: profile.district || null,
      division: profile.division || null,
      privacy: profile.locationPrivacy,
    };
  }
  
  // EXACT - return precise coordinates
  return {
    latitude: profile.latitude || null,
    longitude: profile.longitude || null,
    locationName: profile.locationName || null,
    district: profile.district || null,
    division: profile.division || null,
    privacy: profile.locationPrivacy,
  };
}

/**
 * Cache location data in Redis for fast access
 */
export async function cacheUserLocation(
  redisClient: any,
  userId: string,
  location: {
    latitude: number;
    longitude: number;
    district: string;
    division: string;
  },
  ttlSeconds: number = 3600
): Promise<void> {
  const key = `location:user:${userId}`;
  await redisClient.setex(key, ttlSeconds, JSON.stringify(location));
}

/**
 * Get cached user location from Redis
 */
export async function getCachedUserLocation(
  redisClient: any,
  userId: string
): Promise<any> {
  const key = `location:user:${userId}`;
  const data = await redisClient.get(key);
  return data ? JSON.parse(data) : null;
}

/**
 * Search products with location-based boosting
 * Products from nearby sellers get higher ranking
 */
export async function searchWithLocationBoost(options: {
  query: string;
  userLatitude: number;
  userLongitude: number;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  limit?: number;
}): Promise<Array<any>> {
  const {
    query,
    userLatitude,
    userLongitude,
    categoryId,
    minPrice,
    maxPrice,
    limit = 50,
  } = options;
  
  // Basic text search (in production, use Elasticsearch)
  const whereClause: any = {
    isActive: true,
    stock: { gt: 0 },
    OR: [
      { name: { contains: query, mode: 'insensitive' } },
      { description: { contains: query, mode: 'insensitive' } },
      { tags: { has: query } },
    ],
    store: {
      isActive: true,
      latitude: { not: null },
      longitude: { not: null },
    },
  };
  
  if (categoryId) {
    whereClause.categoryId = categoryId;
  }
  
  if (minPrice !== undefined || maxPrice !== undefined) {
    whereClause.price = {};
    if (minPrice !== undefined) whereClause.price.gte = minPrice;
    if (maxPrice !== undefined) whereClause.price.lte = maxPrice;
  }
  
  const products = await prisma.product.findMany({
    where: whereClause,
    include: {
      store: {
        include: {
          owner: {
            select: {
              trustScore: {
                select: {
                  totalScore: true,
                  level: true,
                },
              },
            },
          },
        },
      },
    },
  });
  
  // Calculate relevance score with location boost
  const scoredProducts = products
    .map((product) => {
      const store = product.store;
      if (!store.latitude || !store.longitude) return null;
      
      const distance = calculateDistance(
        userLatitude,
        userLongitude,
        store.latitude,
        store.longitude
      );
      
      // Base relevance from text match (simplified)
      const nameMatch = product.name.toLowerCase().includes(query.toLowerCase())
        ? 100
        : 50;
      
      // Distance boost (closer = higher score)
      const distanceBoost = Math.max(0, 100 - distance * 2);
      
      // Trust score boost
      const trustBoost = store.owner.trustScore
        ? store.owner.trustScore.totalScore / 10
        : 0;
      
      // Verified seller boost
      const verifiedBoost = store.isVerified ? 20 : 0;
      
      const totalScore = nameMatch + distanceBoost + trustBoost + verifiedBoost;
      
      return {
        ...product,
        distance,
        relevanceScore: Math.round(totalScore * 100) / 100,
        deliverySpeed: getDeliverySpeed(distance),
      };
    })
    .filter((p): p is NonNullable<typeof p> => p !== null)
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, limit);
  
  return scoredProducts;
}

/**
 * Get trending products in a specific area
 */
export async function getTrendingInArea(options: {
  latitude: number;
  longitude: number;
  radiusKm: number;
  limit?: number;
}): Promise<Array<any>> {
  const { latitude, longitude, radiusKm, limit = 20 } = options;
  
  const nearbyProducts = await findNearbyProducts({
    latitude,
    longitude,
    radiusKm,
    limit: 100,
  });
  
  // Sort by view count and sold count (trending metrics)
  const trending = nearbyProducts
    .sort((a, b) => {
      const aScore = a.viewCount * 0.3 + a.soldCount * 0.7;
      const bScore = b.viewCount * 0.3 + b.soldCount * 0.7;
      return bScore - aScore;
    })
    .slice(0, limit);
  
  return trending;
}

/**
 * Calculate shipping cost based on distance
 */
export function calculateShippingCost(
  distanceKm: number,
  weightKg: number = 1,
  baseRate: number = 60
): number {
  // Base rate for first km
  const baseCost = baseRate;
  
  // Distance-based cost
  const distanceCost = Math.max(0, distanceKm - 1) * 5;
  
  // Weight-based cost
  const weightCost = (weightKg - 0.5) * 20;
  
  const total = baseCost + distanceCost + Math.max(0, weightCost);
  
  return Math.round(total);
}

export default {
  calculateDistance,
  getDeliverySpeed,
  estimateDeliveryTime,
  findNearbyStores,
  findNearbyProducts,
  getUserLocation,
  cacheUserLocation,
  getCachedUserLocation,
  searchWithLocationBoost,
  getTrendingInArea,
  calculateShippingCost,
};
