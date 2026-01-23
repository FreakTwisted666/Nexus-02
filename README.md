# NEXUS Fleet Management Platform

**AI-Native Last-Mile Logistics for the Philippines**

[![Status: Production Ready](https://img.shields.io/badge/status-production%20ready-success)](https://github.com)
[![Convex](https://img.shields.io/badge/backend-convex-blue)](https://convex.dev)
[![Expo](https://img.shields.io/badge/mobile-expo-purple)](https://expo.dev)

---

## Overview

NEXUS is an AI-powered fleet management platform for last-mile logistics in Metro Manila. It combines real-time GPS tracking, AI-driven dispatch optimization, and comprehensive fraud detection.

**Key Features:**
- 🤖 **AI Auto-Dispatch** - Optimizes shipment-to-driver assignments using RAG
- 📍 **Real-Time Tracking** - Live driver locations with 10-second GPS updates
- ⚠️ **Fraud Detection** - 5 algorithms (teleportation, VPN, mock location, deviation, gaps)
- 💬 **AI Assistant** - Streaming conversational AI for fleet managers
- 🔧 **Predictive Maintenance** - RAG-based vehicle service predictions
- 📱 **Offline-First** - Driver app works without internet

---

## Tech Stack

| Component | Technology |
|-----------|------------|
| **Backend** | Convex (TypeScript) |
| **AI/ML** | Google Genkit + Gemini 2.0 Flash |
| **Auth** | Clerk (JWT + RBAC) |
| **Mobile** | Expo React Native 54 |
| **Styling** | NativeWind 4.x (Tailwind CSS) |
| **Maps** | OpenRouteService API |
| **Monitoring** | OpenTelemetry + Firebase |

---

## Quick Start

### Prerequisites
- Node.js 18+
- Convex account
- Clerk account
- Google Cloud project (for Gemini API)

### 1. Clone & Install

```bash
git clone <repo-url>
cd Nexus-02
npm install
```

### 2. Configure Environment

```bash
# Copy environment template
cp ai/.env.example ai/.env
cp apps/nexus/.env.example apps/nexus/.env

# Edit with your API keys
```

### 3. Deploy Backend

```bash
npx convex deploy
```

### 4. Initialize AI Knowledge Base

```bash
cd ai
npx tsx rag/initTrafficKnowledge.ts
```

### 5. Run Mobile App

```bash
# Single app for all users (role-based UI)
cd apps/nexus && npm start
```

---

## Project Structure

```
Nexus-02/
├── ai/                    # AI Module (Genkit flows, tools, RAG)
│   ├── flows/            # 4 AI workflows
│   ├── tools/            # 12 Genkit tools
│   ├── prompts/          # DotPrompt templates
│   ├── rag/              # RAG knowledge base (15 docs)
│   └── monitoring/       # OpenTelemetry tracing
│
├── convex/               # Convex Backend
│   ├── schema.ts         # 10 tables with indexes
│   ├── lib/              # Auth, RBAC helpers
│   ├── admin.ts          # Admin API
│   └── [modules]/        # Queries & mutations
│
├── apps/
│   ├── nexus/            # Unified NEXUS App (Single app, role-based UI)
│   │   └── src/
│   │       ├── navigation/  # AppNavigator (role-based routing)
│   │       ├── screens/     # Auth, Manager (8), Driver (4)
│   │       ├── components/  # Shared UI components
│   │       └── hooks/       # Shared hooks
│   │
│   ├── manager/          # Legacy (retained for reference)
│   └── driver/           # Legacy (retained for reference)
│
└── docs/                 # Documentation
```

---

## Features by Role

### Manager/Admin Users

| Screen | Features |
|--------|----------|
| **Dashboard** | KPI cards, active routes, quick actions |
| **Live Map** | Real-time driver pins, route overlays |
| **Exception Center** | Fraud alerts inbox, severity filtering |
| **AI Command** | Streaming chat with auto-dispatch, fraud queries |
| **Shipments** | CRUD shipments, drag-and-drop assignment |
| **Settings** | AI model selection, cost monitoring, admin tools |
| **Audit Logs** | Compliance audit trail with CSV export |

### Driver Users

| Screen | Features |
|--------|----------|
| **Route** | Turn-by-turn navigation, ETA, progress |
| **Checklist** | Pre-route vehicle inspection |
| **History** | Completed deliveries list |
| **POD Capture** | Photo + signature, geofence validation |
| **GPS Tracking** | Background tracking, 10s updates, offline queue |
| **Fraud Detection** | VPN detection, mock location alerts |

---

## AI Workflows

### Auto-Dispatch Flow
```typescript
// Optimize shipment-to-driver assignments
const result = await autoDispatchFlow({
  companyId: "comp_123",
  timeWindow: "2 hours",
  maxRecommendations: 3
});

// Returns: 3 ranked recommendations with confidence scores
```

### Fraud Detection Flow
```typescript
// Analyze driver GPS logs for fraud
const result = await fraudDetectionFlow({
  driverId: "driver_123",
  timeRange: "24 hours"
});

// Returns: Fraud analysis with 5 algorithms
```

### Manager Assistant Flow
```typescript
// Conversational AI for fleet queries
const stream = await managerAssistantFlow({
  question: "Show me delayed drivers"
});

// Returns: Streaming response with tool calls
```

---

## 🤖 AI Agent Selection

NEXUS uses three AI coding agents for development:

| Agent | Best For | Quick Selection |
|-------|----------|-----------------|
| **Gemini CLI** | UI/UX, Frontend, Multi-file refactoring | Is it UI work? |
| **Claude Code** | General development, Architecture, Backend | Default choice |
| **Codex** | CI/CD, Testing, Complex debugging | Infrastructure/Testing? |

📚 **Full guidance:** See [AGENTS.md](./AGENTS.md) for detailed agent selection criteria, decision trees, and coordination patterns.

---

## Documentation

- [**AGENTS.md**](./AGENTS.md) - AI agent selection guide
- [**SPEC.md**](./SPEC.md) - Complete technical specification (architecture, data model, security, deployment)
- [**docs/standards.md**](./docs/standards.md) - Engineering and agent-selection standards
- [**Deployment Guide**](./DEPLOYMENT_GUIDE.md) - Production deployment steps
- [**Orchestration Complete**](./ORCHESTRATION_COMPLETE.md) - Full implementation overview
- [**CLAUDE.md**](./CLAUDE.md) - Project architecture & standards

---

## Status

| Component | Status |
|-----------|--------|
| **AI Module** | ✅ Complete (4 flows, 12 tools) |
| **Convex Backend** | ✅ Complete (10 tables) |
| **NEXUS Mobile App** | ✅ Complete (Single app, role-based UI: 8 manager + 4 driver screens) |
| **Integration** | ✅ Complete |
| **Documentation** | ✅ Complete |

**Note:** The NEXUS app is now a **single mobile application** with role-based UI. The legacy `apps/manager` and `apps/driver` directories are retained for reference only.

**Total: 36/36 tasks (100%)**

---

## License

Proprietary - All rights reserved

---

**Built with ❤️ using Genkit, Convex, and Expo**
