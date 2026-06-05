/**
 * Location Routes - API endpoints for location-based features
 */

import { Router } from 'express';
import * as locationController from '../controllers/location.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

// Public routes (no authentication required)
router.get('/stores/nearby', locationController.findNearbyStores);
router.get('/products/nearby', locationController.findNearbyProducts);
router.get('/search', locationController.searchWithLocation);
router.get('/trending', locationController.getTrendingInArea);
router.get('/local-market', locationController.getLocalMarket);
router.post('/shipping/calculate', locationController.calculateShipping);

// Protected routes (authentication required)
router.use(authenticate);
router.post('/update', locationController.updateLocation);
router.get('/me', locationController.getMyLocation);

export default router;
