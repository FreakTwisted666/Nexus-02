# Project Rules: NEXUS Fleet Management Platform

## Type Safety
- **Strict Mode:** TypeScript strict mode is mandatory.
- **No `any`:** Use explicit types or `unknown`.
- **Validation:** Use `zod` for all Genkit flow inputs/outputs and Convex `v` validators for schema definitions.

## Testing
- **Framework:** Use **Vitest** for unit and integration tests (especially for Convex actions and AI workflows).
- **E2E:** Use **Detox** for mobile application testing.
- **Coverage:** Aim for 80%+ coverage on core logistics logic (dispatching, fraud detection).

## Code Quality & Style
- **Formatting:** Prettier with standard defaults.
- **Linting:** ESLint with React/TypeScript best practices.
- **Complexity:** Keep Convex functions modular; extract complex AI logic into Genkit flows.

## Documentation
- **Docstrings:** Required for all exported Convex functions (`query`, `mutation`, `action`) and Genkit flows.
- **AI Tracing:** Ensure all AI flows are properly instrumented with OpenTelemetry/Firebase as per SPEC.md.

## Agent Selection Standards

When using AI coding agents, follow these guidelines:

### Agent Assignment by Component

| Directory | Primary Agent | Notes |
|-----------|---------------|-------|
| `apps/nexus/` | Gemini CLI | Single app, role-based UI, needs visual verification |
| `apps/manager/`, `apps/driver/` | Gemini CLI | Legacy reference (retained) |
| `convex/`, `ai/` | Claude Code | Backend/AI logic |
| `.github/`, `.husky/` | Codex | Infrastructure, strict workflows |
| `docs/` | Claude Code | Documentation writing |

### Selection Rules

1. **UI/UX work** → Gemini CLI (visual verification critical)
2. **Infrastructure/CI/CD** → Codex (strict workflow execution)
3. **Complex debugging/testing** → Codex (systematic approach)
4. **General development** → Claude Code (flexible, good default)

### Multi-Agent Coordination

For tasks spanning multiple components:
1. Identify primary agent based on dominant task type
2. Use secondary agent for supporting work
3. Follow Primary/Secondary or Sequential Handoff patterns

📚 **Full guidance:** [AGENTS.md](../AGENTS.md) | [docs/agents/](./agents/)
