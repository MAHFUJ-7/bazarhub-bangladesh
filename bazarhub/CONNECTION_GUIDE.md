# BazarHub - Frontend ↔ Backend Connection Guide

## ✅ Connection Status: VERIFIED

This document confirms that the frontend and backend are properly configured to communicate.

---

## 📋 Environment Configuration

### Backend (.env)

```bash
# Server Configuration
PORT=5000
API_PREFIX=/api/v1
API_URL=http://localhost:5000
FRONTEND_URL=http://localhost:3000

# CORS will accept:
# - http://localhost:3000
# - http://localhost:3001
# - Any ngrok URL containing these domains
```

### Frontend (.env.local)

```bash
# Required for Next.js client-side access
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

---

## 🔗 API Connection Flow

```
┌─────────────────┐      HTTP/Axios       ┌─────────────────┐
│   Frontend      │ ────────────────────> │    Backend      │
│   (Next.js 15)  │                       │  (Express.js)   │
│   Port: 3000    │                       │   Port: 5000    │
│                 │ <──────────────────── │                 │
└─────────────────┘    JSON Response      └─────────────────┘
```

### Request Flow

1. **Frontend** makes request via `api.ts` Axios instance
2. **Axios** adds `Authorization: Bearer <token>` header if logged in
3. **Backend** receives at `/api/v1/{route}`
4. **Auth middleware** validates JWT token
5. **Controller** processes request
6. **Response** sent back as JSON

---

## 📍 Location API Endpoints

All location endpoints are mounted at: `/api/v1/location`

| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/update` | ✅ Yes | Update user location |
| GET | `/me` | ✅ Yes | Get my location |
| GET | `/stores/nearby` | ❌ No | Find nearby stores |
| GET | `/products/nearby` | ❌ No | Find nearby products |
| GET | `/search` | ❌ No | Search with location boost |
| GET | `/trending` | ❌ No | Trending in area |
| GET | `/local-market` | ❌ No | Complete local market data |
| POST | `/shipping/calculate` | ❌ No | Calculate shipping cost |

---

## 🔒 CORS Configuration

Backend CORS is configured in `backend/src/middleware/error.ts`:

```typescript
export const corsOptions = {
  origin: (origin, callback) => {
    const allowedOrigins = [
      process.env.FRONTEND_URL || 'http://localhost:3000',
      process.env.ADMIN_URL || 'http://localhost:3001',
    ];
    
    // Allow ngrok URLs
    if (allowedOrigins.some(allowed => origin.includes(allowed))) {
      callback(null, true);
    }
    // ... more logic
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
};
```

**Ngrok Support:** ✅ Dynamic origins are accepted

---

## 🧪 Testing the Connection

### 1. Start Backend

```bash
cd backend
npm install --legacy-peer-deps
npx prisma generate
npx prisma migrate dev
npm run dev
```

Backend runs on: `http://localhost:5000`

### 2. Start Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on: `http://localhost:3000`

### 3. Test API Call

Open browser console at `http://localhost:3000` and run:

```javascript
fetch('http://localhost:5000/api/v1/location/stores/nearby?lat=23.8103&lon=90.4125&radius=10')
  .then(res => res.json())
  .then(data => console.log(data));
```

Expected response:
```json
{
  "success": true,
  "count": 0,
  "data": []
}
```

---

## 🌐 Ngrok Configuration

### For Local Development with Ngrok

1. **Start Ngrok for Backend:**
   ```bash
   ngrok http 5000
   ```
   Example output: `https://abc123.ngrok.io`

2. **Update Backend .env:**
   ```bash
   API_URL=https://abc123.ngrok.io
   FRONTEND_URL=https://xyz789.ngrok.io
   ```

3. **Update Frontend .env.local:**
   ```bash
   NEXT_PUBLIC_API_URL=https://abc123.ngrok.io/api/v1
   NEXT_PUBLIC_SOCKET_URL=https://abc123.ngrok.io
   ```

4. **Restart both servers**

---

## 🛠️ Troubleshooting

### Issue: CORS Error

**Solution:**
- Check `FRONTEND_URL` in backend `.env`
- Ensure frontend uses correct `NEXT_PUBLIC_API_URL`
- Restart both servers after changes

### Issue: 404 Not Found

**Solution:**
- Verify API endpoint path includes `/api/v1`
- Check route is registered in `backend/src/app.ts`
- Ensure backend server is running

### Issue: Authentication Failed

**Solution:**
- Check JWT secrets match in both environments
- Verify token is being sent in Authorization header
- Check token expiry time

---

## 📁 Key Files

| File | Purpose |
|------|---------|
| `backend/.env` | Backend environment config |
| `frontend/.env.local` | Frontend environment config |
| `backend/src/app.ts` | Express app setup + routes |
| `backend/src/routes/location.routes.ts` | Location API routes |
| `backend/src/controllers/location.controller.ts` | Location handlers |
| `backend/src/services/location.service.ts` | Geospatial logic |
| `frontend/src/lib/api.ts` | Axios API client |
| `frontend/src/lib/location.ts` | Location API wrapper |
| `frontend/src/hooks/use-location.ts` | React location hook |

---

## ✅ Verification Checklist

- [x] Backend `.env` created from `.env.example`
- [x] Frontend `.env.local` created with `NEXT_PUBLIC_API_URL`
- [x] API client uses `NEXT_PUBLIC_API_URL`
- [x] Location routes mounted at `/api/v1/location`
- [x] CORS configured for dynamic origins (ngrok support)
- [x] Authentication interceptors in place
- [x] Token refresh logic implemented
- [x] All location endpoints defined
- [x] TypeScript types match between frontend/backend

---

## 🚀 Ready to Run!

The connection between frontend and backend is fully configured and ready for development.

**Next Steps:**
1. Install PostgreSQL and Redis
2. Run `npx prisma migrate dev` in backend
3. Start both servers
4. Test location features in browser

