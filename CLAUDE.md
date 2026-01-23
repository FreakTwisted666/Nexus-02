# NEXUS - Fleet Management Platform

> **AI-native, mobile-first last-mile logistics platform for the Philippines.**

See @.claude/CLAUDE.md for complete project documentation and instructions.

## Quick Start

```bash
# Mobile App (Expo)
cd apps/nexus && npm start

# Convex Backend
npx convex dev

# AI Workflows (Genkit)
genkit start -- npx tsx ai/flows/autoDispatch.ts
```

## Key Commands

| Command | Purpose |
|---------|---------|
| `npm run quality` | Run lint + format + type-check + tests |
| `npm run lint:fix` | Auto-fix ESLint issues |
| `npm run test:coverage` | Generate coverage reports |
| `npx convex deploy --prod` | Deploy backend to production |

## Project Structure

```
nexus-02/
├── ai/             # Genkit flows, tools, prompts
├── apps/
│   ├── manager/    # Legacy manager app (being consolidated)
│   ├── driver/     # Legacy driver app (being consolidated)
│   └── nexus/      # Unified app (single app, role-based UI)
├── convex/         # Backend: schema, queries, mutations
├── docs/           # Project documentation
└── shared/         # Shared utilities and types
```

## Essential Reading

- `@SPEC.md` - Complete system architecture (see Section 13 for Phase 2: Customer Tracking API)
- `@PRD.md` - Product requirements
- `@docs/API_TRACKING.md` - Public tracking API documentation
- `@.claude/rules/brownfield-safety.md` - **Read before making changes!**

## Phase 2 Features (In Design)

**Customer Tracking API** - Public endpoints for shipment visibility:
- `GET /v1/track/:trackingNumber` - Public tracking (no auth)
- `GET /v1/shipments/:trackingNumber` - B2B partner API (requires API key)
- Tracking widget for website embedding
- See `@docs/API_TRACKING.md` for full specification
