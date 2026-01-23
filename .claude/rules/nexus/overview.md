# NEXUS Project Overview

NEXUS is an AI-native, mobile-first fleet management platform for last-mile logistics in the Philippines.

## Tech Stack

| Component | Technology | Purpose |
|-----------|------------|---------|
| **Backend** | Convex (TypeScript) | Reactive backend, real-time data sync |
| **AI Orchestration** | Google Genkit + Gemini 2.0 Flash | AI workflows (auto-dispatch, fraud detection) |
| **Mobile App** | Expo React Native ~54.0 | Single mobile app with role-based UI |
| **Styling** | NativeWind 4.x (Tailwind CSS) | Utility-first styling |
| **Navigation** | React Navigation 7.x | Screen navigation |
| **Authentication** | Clerk Expo | JWT-based auth with RBAC |
| **Mapping** | OpenRouteService | Routing and geospatial operations |

## Architecture

This is a **monorepo** structure with three main components:

```
nexus-02/
├── ai/             # AI Module: Genkit flows, tools, and prompts
├── apps/
│   ├── manager/    # Manager App (legacy - being consolidated)
│   ├── driver/     # Driver App (legacy - being consolidated)
│   └── nexus/      # Unified NEXUS App (target - single app, role-based UI)
├── convex/         # Backend: schema, queries, mutations, actions
├── docs/           # Project documentation
└── shared/         # Shared utilities and types
```

## Single App Architecture

**NEXUS is a single mobile application** that adapts its UI based on the authenticated user's role:

- **Role-Based Navigation:** Users see different screens based on their role in the `users` table
- **admin/manager** → ManagerStack (8 screens)
- **driver** → DriverStack (4 screens)

## Development Commands

### Mobile App

```bash
cd apps/nexus
npm start          # Start Expo dev server
npm run android    # Run on Android emulator/device
npm run ios        # Run on iOS simulator (macOS only)
npm test           # Run tests
```

### Convex Backend

```bash
# Development (from project root)
npx convex dev

# Deploy to production
npx convex deploy --prod

# Generate types for TypeScript
npx convex dev --typecheck=generate
```

### AI Workflows (Genkit)

```bash
# Start Genkit Developer UI (for testing flows)
genkit start -- npx tsx ai/flows/autoDispatch.ts

# Run specific flow tests
npm run test:genkit
```

## Color System

Defined in `tailwind.config.js`:

| Color | Hex | Usage |
|-------|-----|-------|
| `primary` | #0EA5E9 | Nexus Blue - brand, primary actions |
| `secondary` | #10B981 | Emerald Green - success/secure states |
| `danger` | #EF4444 | Critical Red - fraud/alerts |
| `warning` | #F59E0B | Alert Orange - warnings |

## External Services

| Service | Purpose | Pricing/Quota |
|---------|---------|---------------|
| **Gemini 2.0 Flash** | Primary AI model | $0.075/1M input tokens |
| **OpenRouteService** | Mapping/routing | 2,500 free calls/day |
| **Clerk** | Authentication | JWT tokens, RBAC support |
| **Firebase** | Observability | Trace storage, Genkit monitoring |
