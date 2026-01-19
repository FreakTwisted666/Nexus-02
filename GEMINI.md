# Project Context: NEXUS

## Documentation Assets
- [Product Requirements (PRD)](./PRD.md)
- [Technical Specification (SPEC.md)](./SPEC.md)
- [Backend Spec](./convex/SPEC.md)
- [Manager App Spec](./apps/manager/SPEC.md)
- [Driver App Spec](./apps/driver/SPEC.md)
- [Development Standards](./docs/standards.md)

## Module Map
- **Backend:** `./convex/` (Reactive logic & persistence)
- **AI Module:** `./ai/` (Genkit flows & AI orchestration)
- **Mobile Apps:** 
  - `./apps/manager/` (Fleet management interface)
  - `./apps/driver/` (Driver execution interface)

## Current Status
- **Phase:** Greenfield / Scaffolding
- **Infrastructure:** Convex + Genkit + Expo structure created.
- **Next Steps:** 
  1. Initialize Convex backend (`npx convex dev`).
  2. Scaffold Expo apps in `./apps/`.
  3. Configure Genkit in `./convex/`.

## Strategic Decisions
- **Mobile-Only MVP:** The Web Admin dashboard (`apps/web-admin`) has been descoped from Phase 1. All administrative features (AI config, API keys, Cost monitoring) are consolidated into the **Manager App Settings Screen** to ensure total mobility.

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

