# BazarHub Bangladesh - Location-Based Marketplace System

## Overview

Comprehensive location-aware commerce system with geospatial features, privacy controls, and delivery optimization.

## Features Implemented

### 1. User Location System ✅

**Database Fields (Profile):**
- `latitude`, `longitude` - GPS coordinates
- `locationName` - Human-readable name
- `locationPrivacy` - EXACT, APPROXIMATE, HIDDEN

**Privacy Levels:**
- **EXACT**: Precise GPS for accurate results
- **APPROXIMATE**: City-level (±5km randomization)
- **HIDDEN**: District only, no coordinates

### 2. Seller Location System ✅

**Database Fields (Store):**
- `latitude`, `longitude` - Store GPS
- `serviceRadiusKm` - Delivery radius (default: 10km)
- `sellingScope` - LOCAL, DISTRICT, DIVISION, NATIONWIDE

### 3. Nearby Search ✅

**API Endpoints:**
```
GET /api/v1/location/stores/nearby?lat=23.8103&lon=90.4125&radius=10
GET /api/v1/location/products/nearby?lat=23.8103&lon=90.4125&radius=10
GET /api/v1/location/search?q=iphone&lat=23.8103&lon=90.4125
GET /api/v1/location/trending?lat=23.8103&lon=90.4125
GET /api/v1/location/local-market?lat=23.8103&lon=90.4125
```

**Filters:**
- Radius: 1km, 5km, 10km, 25km, 50km, Nationwide
- Category, Price range, Condition
- Verified seller, Minimum trust score

### 4. Distance & Delivery ✅

**Haversine Formula:** Accurate Earth-surface distance

**Delivery Speed:**
- FAST: ≤10km (same-day)
- MEDIUM: 10-50km (1-2 days)
- SLOW: >50km (3+ days)

**Shipping Cost:**
- Base: 60 BDT (first km)
- Distance: 5 BDT/km
- Weight: 20 BDT/kg

### 5. Frontend Integration ✅

**React Hook:**
```typescript
const { 
  currentLocation, 
  detectLocation, 
  nearbyProducts,
  searchNearby 
} = useLocation();
```

**Components:**
- `LocationPicker` - Set location UI
- Distance badges, delivery indicators

## Files Created/Modified

### Backend
- `prisma/schema.prisma` - Added location fields, enums
- `services/location.service.ts` - Geospatial logic
- `controllers/location.controller.ts` - API handlers
- `routes/location.routes.ts` - Route definitions
- `app.ts` - Mounted location routes

### Frontend
- `lib/api.ts` - Axios client
- `lib/location.ts` - Location API client
- `hooks/use-location.ts` - React hook
- `components/location-picker.tsx` - UI component

## Quick Start

### Update Database Schema
```bash
cd backend
npx prisma generate
npx prisma migrate dev --name add_location_system
```

### Use in Frontend
```tsx
import { useLocation } from '@/hooks/use-location';
import LocationPicker from '@/components/location-picker';

function Page() {
  const { currentLocation, loadNearbyProducts } = useLocation();
  
  return (
    <LocationPicker />
  );
}
```

## Test Coordinates (Bangladesh)

| City | Latitude | Longitude |
|------|----------|-----------|
| Dhaka | 23.8103 | 90.4125 |
| Chittagong | 22.3569 | 91.7832 |
| Sylhet | 24.8949 | 91.8687 |
| Khulna | 22.8456 | 89.5403 |
| Rajshahi | 24.3745 | 88.6042 |

## Security

✅ User consent required for location access
✅ Privacy levels enforced at database level
✅ Approximate mode adds random offset
✅ Public endpoints don't expose user identities
✅ Authentication required for location updates
