/**
 * Location Controller - Handle location-based API requests
 */

import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import locationService from '../services/location.service';
import { asyncHandler } from '../utils/helpers';
import { AppError } from '../utils/errors';

const prisma = new PrismaClient();

/**
 * Update user's current location
 * POST /api/location/update
 */
export const updateLocation = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError('Unauthorized', 401);
    }

    const { latitude, longitude, locationName, district, division, upazila, privacy } =
      req.body;

    // Validate coordinates
    if (latitude !== undefined) {
      if (typeof latitude !== 'number' || latitude < -90 || latitude > 90) {
        throw new AppError('Invalid latitude', 400);
      }
    }

    if (longitude !== undefined) {
      if (typeof longitude !== 'number' || longitude < -180 || longitude > 180) {
        throw new AppError('Invalid longitude', 400);
      }
    }

    // Validate privacy level
    const validPrivacy = ['EXACT', 'APPROXIMATE', 'HIDDEN'];
    if (privacy && !validPrivacy.includes(privacy)) {
      throw new AppError('Invalid privacy level', 400);
    }

    // Update profile with location
    const profile = await prisma.profile.update({
      where: { userId },
      data: {
        ...(latitude !== undefined && { latitude }),
        ...(longitude !== undefined && { longitude }),
        ...(locationName && { locationName }),
        ...(district && { district }),
        ...(division && { division }),
        ...(upazila && { upazila }),
        ...(privacy && { locationPrivacy: privacy }),
      },
      select: {
        id: true,
        latitude: true,
        longitude: true,
        locationName: true,
        district: true,
        division: true,
        upazila: true,
        locationPrivacy: true,
      },
    });

    // Cache in Redis if available
    try {
      const redisClient = (req.app as any).get('redis');
      if (redisClient && latitude && longitude) {
        await locationService.cacheUserLocation(redisClient, userId, {
          latitude,
          longitude,
          district: district || '',
          division: division || '',
        });
      }
    } catch (error) {
      console.log('Redis caching failed:', error);
    }

    res.json({
      success: true,
      message: 'Location updated successfully',
      data: profile,
    });
  }
);

/**
 * Get user's current location
 * GET /api/location/me
 */
export const getMyLocation = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    throw new AppError('Unauthorized', 401);
  }

  const location = await locationService.getUserLocation(userId);

  if (!location) {
    throw new AppError('Location not set', 404);
  }

  res.json({
    success: true,
    data: location,
  });
});

/**
 * Find nearby stores
 * GET /api/location/stores/nearby?lat=23.8103&lon=90.4125&radius=10
 */
export const findNearbyStores = asyncHandler(
  async (req: Request, res: Response) => {
    const {
      lat,
      lon,
      radius = 10,
      limit = 20,
      sellingScope,
    } = req.query;

    const latitude = parseFloat(lat as string);
    const longitude = parseFloat(lon as string);
    const radiusKm = parseFloat(radius as string);

    if (isNaN(latitude) || isNaN(longitude)) {
      throw new AppError('Invalid coordinates', 400);
    }

    const stores = await locationService.findNearbyStores({
      latitude,
      longitude,
      radiusKm: radiusKm || 10,
      limit: parseInt(limit as string) || 20,
      sellingScope: sellingScope as string,
    });

    res.json({
      success: true,
      count: stores.length,
      data: stores,
    });
  }
);

/**
 * Find nearby products
 * GET /api/location/products/nearby?lat=23.8103&lon=90.4125&radius=10&category=electronics&minPrice=100&maxPrice=50000
 */
export const findNearbyProducts = asyncHandler(
  async (req: Request, res: Response) => {
    const {
      lat,
      lon,
      radius = 10,
      category,
      minPrice,
      maxPrice,
      condition,
      verifiedSeller,
      minTrustScore,
      limit = 50,
    } = req.query;

    const latitude = parseFloat(lat as string);
    const longitude = parseFloat(lon as string);
    const radiusKm = parseFloat(radius as string);

    if (isNaN(latitude) || isNaN(longitude)) {
      throw new AppError('Invalid coordinates', 400);
    }

    // Get category ID if slug provided
    let categoryId: string | undefined;
    if (category) {
      const cat = await prisma.category.findUnique({
        where: { slug: category as string },
        select: { id: true },
      });
      categoryId = cat?.id;
    }

    const products = await locationService.findNearbyProducts({
      latitude,
      longitude,
      radiusKm: radiusKm || 10,
      categoryId,
      minPrice: minPrice ? parseFloat(minPrice as string) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice as string) : undefined,
      condition: condition as string,
      verifiedSeller: verifiedSeller === 'true',
      minTrustScore: minTrustScore ? parseInt(minTrustScore as string) : undefined,
      limit: parseInt(limit as string) || 50,
    });

    res.json({
      success: true,
      count: products.length,
      data: products,
    });
  }
);

/**
 * Search with location boost
 * GET /api/location/search?q=iphone&lat=23.8103&lon=90.4125
 */
export const searchWithLocation = asyncHandler(
  async (req: Request, res: Response) => {
    const { q, lat, lon, category, minPrice, maxPrice, limit = 50 } = req.query;

    if (!q) {
      throw new AppError('Search query is required', 400);
    }

    const latitude = parseFloat(lat as string);
    const longitude = parseFloat(lon as string);

    if (isNaN(latitude) || isNaN(longitude)) {
      throw new AppError('Coordinates required for location search', 400);
    }

    // Get category ID if slug provided
    let categoryId: string | undefined;
    if (category) {
      const cat = await prisma.category.findUnique({
        where: { slug: category as string },
        select: { id: true },
      });
      categoryId = cat?.id;
    }

    const products = await locationService.searchWithLocationBoost({
      query: q as string,
      userLatitude: latitude,
      userLongitude: longitude,
      categoryId,
      minPrice: minPrice ? parseFloat(minPrice as string) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice as string) : undefined,
      limit: parseInt(limit as string) || 50,
    });

    res.json({
      success: true,
      count: products.length,
      data: products,
    });
  }
);

/**
 * Get trending products in area
 * GET /api/location/trending?lat=23.8103&lon=90.4125&radius=10
 */
export const getTrendingInArea = asyncHandler(
  async (req: Request, res: Response) => {
    const { lat, lon, radius = 10, limit = 20 } = req.query;

    const latitude = parseFloat(lat as string);
    const longitude = parseFloat(lon as string);
    const radiusKm = parseFloat(radius as string);

    if (isNaN(latitude) || isNaN(longitude)) {
      throw new AppError('Invalid coordinates', 400);
    }

    const trending = await locationService.getTrendingInArea({
      latitude,
      longitude,
      radiusKm: radiusKm || 10,
      limit: parseInt(limit as string) || 20,
    });

    res.json({
      success: true,
      count: trending.length,
      data: trending,
    });
  }
);

/**
 * Calculate shipping cost
 * POST /api/location/shipping/calculate
 */
export const calculateShipping = asyncHandler(
  async (req: Request, res: Response) => {
    const { fromLat, fromLon, toLat, toLon, weight = 1 } = req.body;

    if (
      typeof fromLat !== 'number' ||
      typeof fromLon !== 'number' ||
      typeof toLat !== 'number' ||
      typeof toLon !== 'number'
    ) {
      throw new AppError('Invalid coordinates', 400);
    }

    const distance = locationService.calculateDistance(
      fromLat,
      fromLon,
      toLat,
      toLon
    );

    const deliverySpeed = locationService.getDeliverySpeed(distance);
    const estimatedTime = locationService.estimateDeliveryTime(
      distance,
      deliverySpeed
    );
    const shippingCost = locationService.calculateShippingCost(
      distance,
      parseFloat(weight) || 1
    );

    res.json({
      success: true,
      data: {
        distanceKm: Math.round(distance * 100) / 100,
        deliverySpeed,
        estimatedDelivery: estimatedTime,
        shippingCost,
        currency: 'BDT',
      },
    });
  }
);

/**
 * Get local market data (nearby everything)
 * GET /api/location/local-market?lat=23.8103&lon=90.4125
 */
export const getLocalMarket = asyncHandler(
  async (req: Request, res: Response) => {
    const { lat, lon, radius = 25 } = req.query;

    const latitude = parseFloat(lat as string);
    const longitude = parseFloat(lon as string);
    const radiusKm = parseFloat(radius as string);

    if (isNaN(latitude) || isNaN(longitude)) {
      throw new AppError('Invalid coordinates', 400);
    }

    // Get nearby stores
    const nearbyStores = await locationService.findNearbyStores({
      latitude,
      longitude,
      radiusKm,
      limit: 10,
    });

    // Get nearby products
    const nearbyProducts = await locationService.findNearbyProducts({
      latitude,
      longitude,
      radiusKm,
      limit: 20,
    });

    // Get trending
    const trending = await locationService.getTrendingInArea({
      latitude,
      longitude,
      radiusKm,
      limit: 10,
    });

    res.json({
      success: true,
      data: {
        nearbyStores: {
          count: nearbyStores.length,
          items: nearbyStores,
        },
        nearbyProducts: {
          count: nearbyProducts.length,
          items: nearbyProducts,
        },
        trending: {
          count: trending.length,
          items: trending,
        },
        searchCenter: {
          latitude,
          longitude,
          radiusKm,
        },
      },
    });
  }
);

export default {
  updateLocation,
  getMyLocation,
  findNearbyStores,
  findNearbyProducts,
  searchWithLocation,
  getTrendingInArea,
  calculateShipping,
  getLocalMarket,
};
