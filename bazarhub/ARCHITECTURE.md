# BazarHub Bangladesh - System Architecture

## Overview
BazarHub is a production-grade, full-stack digital commerce ecosystem built specifically for Bangladesh with trust-first architecture.

## Architecture Pattern: Clean Architecture + Event-Driven

```
┌─────────────────────────────────────────────────────────────────┐
│                        PRESENTATION LAYER                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │   Web App   │  │  Mobile PWA │  │     Admin Dashboard     │  │
│  │  (Next.js)  │  │  (Next.js)  │  │      (Next.js)          │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                         API GATEWAY                              │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              Express.js + TypeScript                      │   │
│  │  • Authentication Middleware  • Rate Limiting             │   │
│  │  • Request Validation         • CORS Management           │   │
│  │  • Error Handling             • Logging                   │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                       APPLICATION LAYER                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │   Commands  │  │    Queries  │  │        Events           │  │
│  │   (Write)   │  │   (Read)    │  │    (Event Bus)          │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        DOMAIN LAYER                              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │  Entities   │  │ Value Objs  │  │    Domain Services      │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     INFRASTRUCTURE LAYER                         │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │PostgreSQL│  │ Redis    │  │Elastic   │  │  Cloudinary    │   │
│  │ (Prisma) │  │ (Cache)  │  │ (Search) │  │  (Storage)     │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘   │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │  bKash   │  │  Nagad   │  │ SSLCom   │  │   Socket.io    │   │
│  │          │  │          │  │  merz    │  │   (Realtime)   │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## Core Modules

### 1. Identity & Verification Module
- NID Upload & OCR Processing
- Face Matching & Liveness Detection
- Admin Review Workflow
- Trust Score Engine

### 2. Marketplace Module
- Product Catalog
- Store Management
- Search & Discovery
- Cart & Wishlist

### 3. Order & Payment Module
- Order Lifecycle Management
- Escrow Payment System
- Multi-payment Gateway Integration
- Refund & Dispute Handling

### 4. Communication Module
- Real-time Chat (Socket.io)
- Notification System
- Email & SMS Integration

### 5. Anti-Fraud Module
- AI Fraud Detection
- Device Fingerprinting
- Risk Scoring Engine
- Audit Logging

### 6. Admin Module
- User Management
- Verification Review
- Analytics Dashboard
- System Configuration

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15, React, TypeScript, Tailwind CSS, ShadCN UI |
| State Management | Redux Toolkit, React Query |
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL 15+ |
| ORM | Prisma |
| Cache | Redis |
| Search | Elasticsearch |
| Realtime | Socket.io |
| Storage | Cloudinary |
| Auth | JWT, Refresh Tokens, OAuth (Google/Facebook) |
| Payments | bKash, Nagad, Rocket, SSLCommerz, COD |

## Security Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     SECURITY LAYERS                              │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  Layer 1: Network Security                                  │ │
│  │  • HTTPS/TLS  • CORS  • Helmet Headers  • Rate Limiting    │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  Layer 2: Application Security                              │ │
│  │  • JWT Auth  • RBAC  • CSRF Protection  • Input Validation │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  Layer 3: Data Security                                     │ │
│  │  • Encryption  • SQL Injection Prevention  • XSS Protection│ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  Layer 4: Fraud Prevention                                  │ │
│  │  • Device Fingerprinting  • IP Tracking  • AI Detection    │ │
│  └────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow

### User Registration & Verification Flow
```
User Signup → Email/Phone Verification → NID Upload → Live Selfie → 
OCR Processing → Face Matching → Liveness Check → Admin Review → 
Verification Approved → Trust Score Calculated → Verified User
```

### Order Flow
```
Browse → Add to Cart → Checkout → Select Address → Choose Payment → 
Create Order → Payment Held in Escrow → Seller Confirms → Ship → 
Delivered → Buyer Confirms → Funds Released → Review
```

### Chat Flow
```
User A sends message → Socket.io emits → Server validates → 
Store in DB → Emit to User B → Read receipt → Notification
```

## Scalability Strategy

1. **Horizontal Scaling**: Stateless API servers behind load balancer
2. **Database Scaling**: Read replicas, connection pooling, query optimization
3. **Caching Strategy**: Redis for sessions, product data, user profiles
4. **Search Scaling**: Elasticsearch cluster for product search
5. **CDN**: Cloudinary for static assets and media
6. **Queue System**: Bull/Redis for async jobs (emails, notifications, OCR)
7. **Microservices Ready**: Modular monolith designed for future service extraction

## Deployment Architecture (Local Development)

```
┌─────────────────────────────────────────────────────────────────┐
│                    LOCAL DEVELOPMENT STACK                       │
│                                                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │
│  │  Frontend    │    │   Backend    │    │  Admin Panel │       │
│  │  Port 3000   │    │   Port 5000  │    │   Port 3001  │       │
│  └──────────────┘    └──────────────┘    └──────────────┘       │
│         │                   │                   │                │
│         └───────────────────┼───────────────────┘                │
│                             │                                    │
│         ┌───────────────────┼───────────────────┐                │
│         │                   │                   │                │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │
│  │  PostgreSQL  │    │    Redis     │    │Elasticsearch │       │
│  │  Port 5432   │    │   Port 6379  │    │   Port 9200  │       │
│  └──────────────┘    └──────────────┘    └──────────────┘       │
└─────────────────────────────────────────────────────────────────┘
```

## Environment Configuration

See `.env.example` files in backend and frontend directories for configuration options.

## Ngrok Support

The system supports Ngrok tunnels for:
- External webhook callbacks (payments, shipping)
- Testing mobile apps against local backend
- Sharing development environment

Configure `API_URL` and `FRONTEND_URL` in environment variables to use Ngrok URLs.
