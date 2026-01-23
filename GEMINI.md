# Project Context: NEXUS

> **Architecture Update (2026-01-22):** NEXUS is a **single mobile application** (`apps/nexus/`) with role-based UI. The legacy `apps/manager` and `apps/driver` directories have been **deleted**. Users see different screens based on their role (admin/manager → ManagerStack, driver → DriverStack).

## Documentation Assets
- [Product Requirements (PRD)](./docs/PRD.md)
- [Technical Specification (SPEC.md)](./SPEC.md)
- [Backend Spec](./convex/SPEC.md)
- [Development Standards](./docs/standards.md)

## Module Map
- **Backend:** `./convex/` (Reactive logic & persistence)
- **AI Module:** `./ai/` (Genkit flows & AI orchestration)
- **Mobile App:** `./apps/nexus/` (Unified app with role-based UI for Manager & Driver)
  - `apps/nexus/src/navigation/` (AppNavigator - role-based routing)
  - `apps/nexus/src/screens/manager/` (8 admin/manager screens)
  - `apps/nexus/src/screens/driver/` (4 driver screens)
  - `apps/nexus/src/screens/auth/` (Shared authentication)

## Current Status
- **Phase:** Optimization & Hardening
- **Infrastructure:** Convex + Genkit + Expo unified app structure.
- **Active Development:** `apps/nexus/` (single mobile app)
- **Technical Debt:** High volume of TypeScript errors (approx. 1900) detected in `convex/` and `ai/` modules, primarily due to `unknown` return types from auth middleware. A comprehensive type system refactor is pending.

## Architecture Notes

### Role-Based Navigation
The NEXUS app uses role-based navigation:
- **admin/manager role** → ManagerStack (8 screens: Dashboard, LiveMap, ExceptionCenter, AICommand, ShipmentList, ShipmentNew, Settings, AuditLogViewer)
- **driver role** → DriverStack (4 screens: Route, Checklist, History, PODCapture)

Role is determined via the `users` table in Convex after Clerk authentication.

### Strategic Decisions
- **Mobile-Only MVP:** The Web Admin dashboard has been descoped from Phase 1. All administrative features are consolidated into the Manager role screens within the single mobile app.
- **Single App Architecture:** Unified codebase reduces duplication, simplifies deployment, and provides consistent UX across all user types.
- **Schema Hardening:** Convex schema (`convex/schema.ts`) has been updated to use stricter types where possible, reducing reliance on `v.any()`.

## Active Workflows

### Continuous Quality Monitor
- **ID:** `continuous-quality-monitor`
- **Objective:** Monitor codebase for quality degradation.
- **Triggers:** File system changes (`**/*.ts`, `**/*.tsx`).
- **Actions:**
  1. Watch for file changes.
  2. Inspect code quality (Complexity checks).
  3. Save quality snapshot to AgentOS memory.
  4. Report system status.

## MCP Usage Guidelines
- Always use Context7 MCP when I need library/API documentation, code generation, setup or configuration steps without me having to explicitly ask.
