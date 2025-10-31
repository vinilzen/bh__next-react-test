# NFL Players Client Application

A Next.js-based client application that displays NFL player data with server-side caching and client-side pagination.

## 🎯 Project Overview

This application fetches NFL player data from the Sleeper API, caches it on the server for optimal performance, and provides a clean, paginated interface for browsing through thousands of players.

## 🏗️ Architecture

### Server-Side (API Route)
**File:** `src/pages/api/players.ts`

The API route implements:
- **In-memory caching** with 1-minute TTL (Time To Live)
- **Data fetching** from Sleeper API (`https://api.sleeper.app/v1/players/nfl`)
- **Pagination logic** on the server side
- **Comprehensive logging** for cache hits/misses and performance monitoring

#### Cache Behavior:
```
First Request → Fetch from Sleeper API → Cache for 60s → Return Page 1
Next Requests (< 60s) → Return from Cache → Fast Response
After 60s → Cache Expired → Fetch Fresh Data → Re-cache
```

#### API Endpoint:
```
GET /api/players?page=1&limit=20
```

**Query Parameters:**
- `page` (default: 1) - Page number to retrieve
- `limit` (default: 20, max: 100) - Number of players per page

**Response Format:**
```json
{
  "data": [
    {
      "id": "player_id",
      "first_name": "John",
      "last_name": "Doe",
      "position": "QB",
      "status": "Active"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 10234,
    "totalPages": 512
  }
}
```

### Client-Side (React Components)
**File:** `src/pages/index.tsx`

The client implements:
- **React state management** for players, pagination, loading, and errors
- **useCallback** hook to prevent unnecessary re-renders
- **useEffect** hook for automatic data fetching on page change
- **Pagination controls** (Previous/Next buttons)
- **Loading and error states** for better UX
- **Responsive table layout** for displaying player data

#### Client Responsibilities:
- Fetch data from the API route
- Manage UI state (loading, errors, current page)
- Handle user interactions (pagination)
- Render player data in a table
- Display pagination controls

## 📊 Data Flow

```
┌─────────────────┐
│  User Browser   │
│   (Client)      │
└────────┬────────┘
         │
         │ 1. User clicks "Next Page"
         │
         ▼
┌─────────────────┐
│  React State    │
│  page = 2       │
└────────┬────────┘
         │
         │ 2. useEffect triggers
         │
         ▼
┌─────────────────────────────────────┐
│  fetch('/api/players?page=2')       │
└────────┬────────────────────────────┘
         │
         │ 3. HTTP Request
         │
         ▼
┌─────────────────────────────────────┐
│  Next.js API Route                  │
│  /api/players                       │
│                                     │
│  ┌──────────────┐                  │
│  │ Check Cache  │                  │
│  └──────┬───────┘                  │
│         │                           │
│         ├─ Cache Hit (< 60s)       │
│         │  ✓ Return from cache     │
│         │                           │
│         └─ Cache Miss/Expired      │
│            ┌──────────────┐        │
│            │ Fetch Sleeper│        │
│            │     API      │        │
│            └──────┬───────┘        │
│                   │                │
│            ┌──────▼───────┐       │
│            │ Cache Data   │       │
│            │ (60s TTL)    │       │
│            └──────────────┘       │
│                                    │
│  ┌──────────────┐                 │
│  │ Paginate     │                 │
│  │ Items 21-40  │                 │
│  └──────────────┘                 │
└────────┬────────────────────────────┘
         │
         │ 4. JSON Response
         │
         ▼
┌─────────────────┐
│  React Updates  │
│  - setPlayers() │
│  - setPagination│
└────────┬────────┘
         │
         │ 5. Re-render
         │
         ▼
┌─────────────────┐
│  User sees      │
│  Page 2 data    │
└─────────────────┘
```

## 🚀 Features

### ✅ Implemented
- [x] Server-side data caching (1-minute TTL)
- [x] Client-side pagination
- [x] Loading states
- [x] Error handling
- [x] Responsive table layout
- [x] Previous/Next navigation
- [x] Page indicator
- [x] Comprehensive server logging
- [x] TypeScript type safety
- [x] Shared types across monorepo

### 💡 Potential Enhancements
- [ ] Search/filter functionality
- [ ] Column sorting
- [ ] Jump to page input
- [ ] Adjustable items per page
- [ ] Player detail view
- [ ] Export to CSV
- [ ] Dark mode support
- [ ] Better styling/UI framework

## 🛠️ Technology Stack

- **Next.js 13.4.19** - React framework with API routes
- **React 18.2.0** - UI library
- **TypeScript 5.1.6** - Type safety
- **Sleeper API** - NFL player data source

## 🏛️ Monorepo Architecture

This application is part of a monorepo with three packages:

### 📦 Package Structure

```
packages/
├── client/          # Next.js frontend (this package)
├── server/          # Express backend (currently unused)
└── shared/          # Shared TypeScript types
```

### Client Package (`@client/app`)
**Currently Active** - This is where the NFL players application lives.

- Next.js application with built-in API routes
- Handles both frontend (React) and backend (API routes)
- Self-contained with server-side caching
- Port: `3000` (default)

**Current API Implementation:**
- Uses Next.js API routes (`/pages/api/players.ts`)
- All server logic runs within Next.js
- No separate backend server needed
- Simpler deployment (single service)

### Server Package (`@server/api`)
**Currently Unused** - Available for future architectural needs.

The server package contains a standalone Express.js backend that's ready for use but not currently part of the players feature. It exists as an architectural option for:

**When You Might Use It:**
- 🔌 **Multiple Clients** - If you build a mobile app or desktop app that needs the same API
- 🔄 **WebSocket Support** - Real-time features (live scores, chat, notifications)
- ⚙️ **Background Jobs** - Cron jobs, scheduled tasks, queue processing
- 🎯 **Complex Backend Logic** - Heavy processing, database management, third-party integrations
- 🔐 **Separate Scaling** - Scale backend independently from frontend
- 🧪 **Microservices** - Break application into smaller, independent services

**Current State:**
- Basic Express server with CORS and health check
- Port: `3001` (default)
- Can be run alongside Next.js client
- Dependencies: Express, CORS, TypeScript

**How to Use (Future):**
```bash
# Run both services simultaneously
cd packages/server && yarn dev    # Port 3001
cd packages/client && yarn dev    # Port 3000

# Client would fetch from http://localhost:3001/api/...
# Instead of /api/... (Next.js API routes)
```

### Shared Package (`@shared/types`)
**Active** - Used by both client and server.

- TypeScript type definitions
- Shared interfaces (`NFLPlayer`, `PaginatedResponse`)
- Ensures type consistency across packages
- Single source of truth for data structures

### 🎯 Current Architecture Decision

For the NFL players feature, we chose **Next.js API Routes** over the standalone Express server because:

✅ **Simpler Deployment** - Single application to deploy  
✅ **Reduced Complexity** - No need to manage multiple services  
✅ **Better DX** - Hot reloading works seamlessly  
✅ **Sufficient for Needs** - Caching and pagination work perfectly in API routes  
✅ **Lower Overhead** - No cross-origin issues, fewer moving parts  

### 🔄 Migration Path (If Needed)

If requirements change and you need the standalone server:

1. **Move API logic** from `client/pages/api/players.ts` to `server/src/routes/players.ts`
2. **Update fetch calls** in client from `/api/players` to `http://localhost:3001/api/players`
3. **Add environment variables** for API URL configuration
4. **Update CORS settings** in server to allow client origin
5. **Deploy separately** - Frontend and backend as independent services

The monorepo structure gives you flexibility to evolve the architecture as your application grows!

## 📦 Installation

```bash
# From the client directory
yarn install
```

## 🏃 Development

```bash
# Start development server
yarn dev

# Build for production
yarn build

# Start production server
yarn start

# Type checking
yarn type-check

# Linting
yarn lint
```

## 🔍 Monitoring & Debugging

The API route includes comprehensive logging to monitor cache behavior:

### Console Log Examples:

**Cache Miss (First Request):**
```
📊 [API Route] Request received at 2025-10-29T10:30:00.000Z
❌ [CACHE] Cache is empty - fetching fresh data
🌐 [API] Fetching data from Sleeper API...
✅ [API] Successfully fetched 10234 players from Sleeper API in 1250ms
💾 [CACHE] Data cached. Will expire at 2025-10-29T10:31:00.000Z
📦 [RESPONSE] Sending page 1/512 (20 players, items 1-20)
```

**Cache Hit (Within 60 seconds):**
```
📊 [API Route] Request received at 2025-10-29T10:30:15.000Z
✨ [CACHE HIT] Returning cached data (age: 15s, expires in: 45s)
📦 [RESPONSE] Sending page 2/512 (20 players, items 21-40)
```

**Cache Expired (After 60+ seconds):**
```
📊 [API Route] Request received at 2025-10-29T10:31:05.000Z
❌ [CACHE] Cache expired (age: 65s, TTL: 60s) - fetching fresh data
🌐 [API] Fetching data from Sleeper API...
✅ [API] Successfully fetched 10234 players from Sleeper API in 1180ms
💾 [CACHE] Data cached. Will expire at 2025-10-29T10:32:05.000Z
📦 [RESPONSE] Sending page 1/512 (20 players, items 1-20)
```

## 📁 Project Structure

```
packages/client/
├── src/
│   ├── pages/
│   │   ├── api/
│   │   │   └── players.ts      # API route with caching
│   │   ├── _app.tsx            # Next.js app wrapper
│   │   └── index.tsx           # Main page with table
│   └── styles/
│       └── globals.css         # Global styles
├── package.json
├── tsconfig.json
├── next.config.js
└── README.md                   # This file
```

## 🔗 Related Files

### Shared Types
**File:** `../shared/src/types.ts`

```typescript
export interface NFLPlayer {
  id: string;
  first_name: string;
  last_name: string;
  position: string;
  status: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
```

## 🎓 Key Concepts

### Why Server-Side Caching?
1. **Reduces API calls** - Sleeper API is only hit once per minute
2. **Faster responses** - Cache lookups are instant
3. **Better UX** - No delays when navigating pages
4. **Cost efficiency** - Minimizes external API usage

### Why Client-Side Pagination?
1. **Better UX** - Instant page transitions (when cached)
2. **Reduced bandwidth** - Only fetch 20 players at a time
3. **Simpler state management** - React manages UI state naturally
4. **Progressive loading** - Users can start browsing immediately

## 🐛 Troubleshooting

### Cache not working?
- Check server console for cache logs
- Ensure server hasn't restarted (cache is in-memory)
- Verify 60-second TTL hasn't expired

### Data not loading?
- Check browser console for errors
- Verify API route is accessible at `/api/players`
- Check network tab for failed requests
- Ensure Sleeper API is accessible

### Pagination issues?
- Verify `page` and `limit` query parameters
- Check pagination state in React DevTools
- Ensure `useEffect` dependencies are correct

## 📝 Notes

- Cache is **in-memory** - Resets on server restart
- Cache is **per-instance** - Separate in serverless environments
- Default page size is **20 players**
- Maximum page size is **100 players**
- Total players: **~10,000+** (varies with Sleeper API)

## 🔐 Security Considerations

- No API keys required (Sleeper API is public)
- Rate limiting not implemented (consider for production)
- Input validation on query parameters
- Error messages don't expose sensitive info

## 📄 License

Part of the mono-repo-starter project.

