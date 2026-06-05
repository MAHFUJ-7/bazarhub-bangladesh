# BazarHub Bangladesh

Production-grade, full-stack digital commerce ecosystem for Bangladesh.

## Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL 15+
- Redis
- npm 9+

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your configuration
npx prisma generate
npx prisma migrate dev
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

## Documentation

| Document | Description |
|----------|-------------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System architecture & design patterns |
| [LOCATION_SYSTEM.md](./LOCATION_SYSTEM.md) | Location-based marketplace features |
| [CONNECTION_GUIDE.md](./CONNECTION_GUIDE.md) | Frontend ↔ Backend connection setup |

## Project Structure

```
bazarhub/
├── backend/                 # Express.js + TypeScript API
│   ├── src/
│   │   ├── config/         # Configuration files
│   │   ├── controllers/    # Route controllers
│   │   ├── domain/         # Domain entities
│   │   ├── infrastructure/ # External services
│   │   ├── middleware/     # Express middleware
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   ├── utils/          # Utilities & helpers
│   │   └── types/          # TypeScript types
│   └── prisma/             # Database schema
├── frontend/               # Next.js 15 + React
│   └── src/
│       ├── app/            # App router pages
│       ├── components/     # Reusable components
│       ├── hooks/          # Custom React hooks
│       ├── lib/            # Libraries & API clients
│       ├── store/          # Redux store
│       ├── styles/         # Global styles
│       └── utils/          # Utility functions
└── ARCHITECTURE.md         # System architecture docs
```

## Features

✅ **Trust-First Architecture**
- NID Verification with OCR
- Face Matching & Liveness Detection
- Dynamic Trust Score System (Bronze → Diamond)

✅ **Security**
- JWT Authentication + Refresh Tokens
- Role-Based Access Control (RBAC)
- Device Fingerprinting
- Fraud Detection AI

✅ **Payments**
- bKash, Nagad, Rocket Integration
- SSLCommerz Gateway
- Escrow Payment System
- Cash on Delivery

✅ **Real-time Features**
- Socket.io Chat System
- Live Notifications
- Order Tracking

✅ **Modern UI/UX**
- Light/Dark/System Themes
- Mobile-First Design
- Framer Motion Animations
- Tailwind CSS + ShadCN UI

## Ngrok Support

The system fully supports Ngrok tunnels:

1. Set `API_URL` in frontend `.env.local` to your Ngrok URL
2. Set `FRONTEND_URL` in backend `.env` to your Ngrok URL
3. CORS is configured to accept dynamic origins

## License

MIT © BazarHub Team
