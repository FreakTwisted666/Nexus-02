# NEXUS Project Documentation

Complete project instructions for Claude Code. See @README for project overview.

## Memory Hierarchy

| Location | Type | Scope |
|----------|------|-------|
| `~/.claude/rules/` | User rules | All your projects |
| `.claude/rules/` | Project rules | This project (team-shared) |
| `.claude/CLAUDE.md` | Project memory | This project (team-shared) |
| `CLAUDE.local.md` | Local overrides | This project only (gitignored) |

---

## Modular Documentation

### Core Project Files
- `@SPEC.md` - Complete system architecture and implementation guide (see Section 13 for Phase 2)
- `@PRD.md` - Product requirements and success metrics
- `@docs/API_TRACKING.md` - **NEW**: Public tracking API documentation (Phase 2)
- `@docs/standards.md` - Type safety, testing, and documentation rules
- `@convex/SPEC.md` - Backend technical specification
- `@package.json` - Available npm commands

### NEXUS Rules (@.claude/rules/nexus/)
- `@.claude/rules/nexus/overview.md` - Project overview, tech stack, commands
- `@.claude/rules/nexus/mobile-app.md` - Mobile app structure and components
- `@.claude/rules/nexus/ai-architecture.md` - Genkit AI flows and tools
- `@.claude/rules/nexus/data-model.md` - Convex schema and data model
- `@.claude/rules/nexus/security-auth.md` - Authentication, RBAC, security rules
- `@.claude/rules/nexus/patterns.md` - Common code patterns
- `@.claude/rules/nexus/testing.md` - Testing requirements and TDD workflow
- `@.claude/rules/nexus/deployment.md` - Deployment procedures

### General Rules (@.claude/rules/)
- `@.claude/rules/brownfield-safety.md` - **CRITICAL**: Brownfield protection (read first!)
- `@.claude/rules/coding-style.md` - Code style (immutability, file organization)
- `@.claude/rules/git-workflow.md` - Commit format and PR workflow
- `@.claude/rules/security.md` - Security guidelines
- `@.claude/rules/testing.md` - Testing requirements (80% coverage, TDD)
- `@.claude/rules/performance.md` - Model selection and context management
- `@.claude/rules/agents.md` - Agent orchestration
- `@.claude/rules/hooks.md` - Hooks system documentation
- `@.claude/rules/patterns.md` - Common patterns
- `@.claude/rules/preference.md` - Orchestrator system prompt

---

## Tech Stack

| Component | Technology |
|-----------|------------|
| Backend | Convex (TypeScript) |
| AI | Genkit + Gemini 2.0 Flash |
| Mobile | Expo React Native ~54.0 |
| Styling | NativeWind 4.x (Tailwind) |
| Navigation | React Navigation 7.x |
| Auth | Clerk Expo |
| Mapping | OpenRouteService |

---

## Standards

### Type Safety
- TypeScript strict mode enabled
- No `any` types - use explicit types or `unknown`
- Zod for validation (Genkit flows)
- Convex validators for schema definitions

### Testing
- Vitest for unit/integration tests
- Detox for E2E mobile testing
- Target: 80%+ coverage on core logistics logic
- TDD workflow enforced

### Code Quality
- Prettier for formatting
- ESLint with React/TypeScript rules
- Docstrings required for all exports
- OpenTelemetry tracing on AI workflows

---

## Commands

```bash
# Mobile App
cd apps/nexus && npm start          # Expo dev server
cd apps/nexus && npm run android    # Android
cd apps/nexus && npm run ios        # iOS (macOS only)

# Convex Backend
npx convex dev                       # Development
npx convex deploy --prod             # Production

# AI Workflows
genkit start -- npx tsx ai/flows/autoDispatch.ts
npm run test:genkit                  # Run flow tests

# Quality (from root)
npm run quality                      # Lint + format + type-check + tests
npm run lint:fix                     # Auto-fix ESLint
npm run test:coverage                # Coverage reports
```

---

## Architecture Points

1. **Single Mobile App** - One Expo app with role-based UI (Manager/Driver)
2. **AI-Native** - Genkit + Gemini 2.0 Flash for auto-dispatch, fraud detection
3. **Convex Backend** - Reactive, real-time data sync
4. **Clerk Auth** - JWT-based authentication with RBAC
5. **OpenRouteService** - Mapping and routing

## Phase 2: Customer-Facing Features (In Design)

**Public Tracking API** - Enable end customers to track shipments:
- `GET /v1/track/:trackingNumber` - No authentication required
- `GET /v1/shipments/:trackingNumber` - B2B partner API (API key auth)
- Embeddable tracking widget for websites
- See `@docs/API_TRACKING.md` and `@SPEC.md` Section 13

**Database Changes**:
- `tracking_tokens` table - Public tracking IDs
- `api_keys` table - Partner authentication

**Implementation Tasks**: 10 tasks registered in AgentOS (Sprint 1: high priority)

---

## References

- **Legacy Apps**: `apps/manager/` and `apps/driver/` are being consolidated into `apps/nexus/`
- **Documentation**: `docs/` contains additional project documentation

---

## Rubber Duck Debugging

Activate with `/duck` for structured debugging using a 6-stage framework.
See @.claude/agents/rubber-duck.md for details.
