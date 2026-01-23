```md
# Execute 11 Pending AgentOS Tasks (Delegated Multi-Agent Runbook)

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

This repository includes ExecPlan requirements in `PLANS.md` (repo root). This document must be maintained in accordance with `PLANS.md`.

## Purpose / Big Picture

Complete the 11 currently-pending AgentOS tasks by delegating work to the most suitable agents (Gemini CLI for UI/UX + Convex MCP as needed, Claude Code for backend/AI logic, Codex for CI/CD/testing/verification) and coordinating the integration + validation into a single coherent, working system.

After completion, a teammate should be able to:

- Sign in/up via Clerk in the Manager and Driver apps with Convex-authenticated requests.
- See live driver tracking on a real map with route overlays and interactive driver details.
- Capture POD with a geofence warning when outside the allowed delivery radius.
- Use reliable routing distance calculation via OpenRouteService with resilient error handling.
- Run AI flows with BYOK support and enforce rate limits/budgets at execution time.
- Receive push notifications (at least end-to-end on device) for key events.
- Have a repeatable CI/CD workflow for staging + production deployments/builds.

## Progress

- [ ] (2026-01-19 21:32Z) Ran Tier 1 baseline `npm test`; `apps/manager` still has multiple failing suites (e.g. `src/__tests__/edge-cases/NavigationEdgeCases.test.tsx` still hits `SyntaxError: Unexpected token 'typeof'`; `ComponentEdgeCases` has hook-related failures).
- [ ] (2026-01-19 21:35Z) Delegated UI tasks to Gemini CLI; partial changes landed locally (Clerk SignedIn/SignedOut + SignIn/SignUp screens + map/route overlay scaffolding). Gemini run later crashed (see Surprises).
- [ ] (2026-01-19 21:35Z) Delegated backend/AI tasks to Claude Code; partial changes landed locally (OpenRouteService fetch-based client + new helper module/scripts present; requires review/verification).
- [x] (2026-01-19 21:34Z) Added CI/CD deploy workflow `.github/workflows/deploy.yml` (staging + production, workflow_dispatch inputs, Convex/EAS + optional Firebase deploy).
- [ ] (2026-01-19) Integrate, resolve conflicts, run Tier 1–3 validation, and mark all 11 tasks complete in AgentOS.

## Surprises & Discoveries

- Observation: Manager tests initially crashed due to React Native Flow syntax (`import typeof`) being loaded in Vitest.
  Evidence: Removing `@testing-library/jest-native/extend-expect` from setup and adding stable host component names in setup allowed `apps/manager/__tests__/regression/navigation-migration.test.ts` to execute (now passes).

- Observation: Gemini CLI execution is unstable under Node v25 on Windows (ConPTY).
  Evidence: Gemini run crashed with `node-pty` error `AttachConsole failed` (see Gemini session output; Node.js v25.0.0).

## Decision Log

- Decision: Split work by agent specialization (UI vs backend/AI vs CI/testing).
  Rationale: Matches `docs/agents/responsibility-matrix.md` and reduces cross-cutting churn.
  Date/Author: 2026-01-19 / Codex

- Decision: Allow Gemini CLI to use Convex MCP for UI-coupled backend changes.
  Rationale: Some UI tasks (auth wiring, real-time map data, assignment interactions, notifications) often require small Convex query/mutation changes; enabling Gemini to touch `convex/` via MCP reduces ping-pong and integration friction.
  Date/Author: 2026-01-19 / Codex

## Outcomes & Retrospective

- (fill in after completion)

## Context and Orientation

The 11 pending AgentOS tasks (as of 2026-01-19) are:

1. Clerk auth UI integration (Manager + Driver apps) + JWT handling + role-based UI rendering.
2. LiveMapScreen maps integration (Mapbox or Google Maps) for real-time driver tracking + overlays + interactions.
3. OpenRouteService integration in `ai/tools/externalApiTools.ts` for route distance (real calls) + error handling + traffic delay retrieval.
4. Geofence warning overlay in POD capture when driver is >100m from delivery location (distance/bearing + confirmation).
5. Push notifications: expo-notifications + FCM setup for alerts/assignments/updates.
6. GitHub Actions deploy workflow `.github/workflows/deploy.yml` for Convex, Firebase, and EAS builds (staging + prod).
7. Seed RAG knowledge base (Manila traffic patterns + maintenance guides) with embedding pipeline to a `knowledge_docs` table.
8. Offline map tile caching in Driver navigation map (download/cache tiles for routes + background sync).
9. BYOK support in AI flows using `company.aiConfig.customApiKey` (fallback to default env key).
10. Rate limiting in AI execution based on company budget + hourly call limits (Convex actions).
11. Drag-and-drop shipment assignment UI (Manager app) with confirmation + visual feedback.

## Repo Constraints

- OS/shell: Windows PowerShell (command chaining uses `;`, not `&&`).
- Package manager: `npm` (repo has `package-lock.json`).
- Layout: monorepo with `apps/*` (mobile apps), `convex/` (backend), `ai/` (AI flows/tools), `.github/workflows` (CI/CD).
- Tools/agents:
  - Gemini CLI: best for UI/UX in `apps/*`; may also use Convex MCP for small, UI-coupled changes in `convex/*`.
  - Claude Code: best for backend/AI work in `convex/` and `ai/`.
  - Codex: best for CI/CD and systematic testing/verification.

## Git State and Recovery

Expected state:

- Start from a clean working tree.

Recovery:

- If integration goes sideways: `git status` to confirm changes; stash or discard:
  - Stash: `git stash -u`
  - Discard: `git reset --hard HEAD`
- Prefer working on short-lived branches per agent (optional):
  - `git checkout -b chore/pending-tasks-gemini`
  - `git checkout -b chore/pending-tasks-claude`
  - `git checkout -b chore/pending-tasks-codex`

## Minimum Working Demo

Smallest reliable demo that proves end-to-end value:

1. Run Tier 1 validation (typecheck + unit tests for touched packages).
2. Launch Manager app and Driver app (one at a time), verify:
   - Clerk SignIn/SignUp renders and can authenticate.
   - Any authenticated Convex call succeeds (no 401 / token mismatch).
3. On a device/emulator, verify:
   - Push notification permission request + receipt of at least one test notification.
   - POD geofence warning appears when outside 100m.
4. Run CI workflow locally as a dry-check where possible (lint/test), and ensure `.github/workflows/deploy.yml` is syntactically valid.

## Plan of Work

### Delegation Summary

- Gemini CLI (UI/UX + Convex MCP when needed):
  - Task 1 (Clerk auth UI in `apps/manager`, `apps/driver`)
  - Task 2 (Live map screen + overlays + interactions)
  - Task 4 (POD geofence UI overlay)
  - Task 8 (Offline tile caching UX + storage + sync controls)
  - Task 11 (Drag-and-drop assignment UI)

- Claude Code (Backend/AI):
  - Task 3 (OpenRouteService tool + traffic delay)
  - Task 7 (RAG seeding scripts + embeddings + `knowledge_docs`)
  - Task 9 (BYOK support in flows)
  - Task 10 (Rate limiting/budget enforcement in Convex actions)
  - Task 5 (Push notifications: backend event emission/formatting as needed; keep UI wiring with Gemini if it touches `apps/*`)

- Codex (CI/CD + Verification + Integration):
  - Task 6 (GitHub Actions deploy workflow)
  - Cross-cutting integration help: resolve merge conflicts, run tests, add missing targeted tests, ensure build green.

### Delegation Prompts (copy/paste)

Gemini (UI):

    gemini -y -p "
    [ACTION] Implement the 5 UI tasks: Clerk auth UI, LiveMapScreen maps integration, POD geofence overlay, offline tile caching UX, drag-and-drop shipment assignment.
    [SCOPE] Primarily change apps/manager and apps/driver; you MAY use Convex MCP to change convex/* when required to support the UI behaviors (keep it minimal and UI-coupled).
    [CONTEXT] Follow existing navigation/styling patterns; use NativeWind conventions already present.
    [SUCCESS] Screens render; interactions work; no TypeScript errors; minimal churn.
    [DELIVERABLE] Commit-ready changes with brief notes per task.
    "

Claude (Backend/AI):

    claude -p /orchestrator "
    [ACTION] Implement backend/AI tasks: OpenRouteService route distance tool (+ traffic delay), RAG seeding into knowledge_docs with embeddings, BYOK support in AI flows, and rate limiting/budget enforcement for AI execution.
    [SCOPE] Prefer ai/ and convex/ changes; do not change apps/* unless required for correctness.
    [SUCCESS] Tools are real-call capable with robust error handling; flows respect BYOK; AI calls enforce per-company limits; migrations/scripts are reproducible.
    [DELIVERABLE] Commit-ready changes + verification commands run + brief report.
    "

Codex (CI/CD + verification):

    # Implement/update .github/workflows/deploy.yml for Convex + Firebase + EAS
    # Then run Tier 1–3 validation and fix integration issues.

### Integration Rules

- Land work in small, reviewable chunks; avoid mega-diffs.
- If a task needs cross-cutting changes, explicitly record it in `Decision Log`.
- If both Gemini and Claude touch `convex/*`, agree on ownership per feature area (auth vs shipments vs gps vs ai) before merging to avoid conflicting rewrites.
- Keep secrets out of repo; use GitHub Secrets for tokens/keys.

## Concrete Steps

0. Baseline (Codex)

    cd C:\Users\Twisted\Desktop\Nexus-02
    git status
    npm -v
    node -v

1. Tier 1 baseline validation (Codex)

    npm test

2. Run delegated agents in parallel (Orchestrator)

    Start-Job { gemini -y -p "<PROMPT_FROM_ABOVE>" }
    Start-Job { claude -p /orchestrator "<PROMPT_FROM_ABOVE>" }
    Get-Job | Wait-Job | Receive-Job

3. CI/CD workflow implementation (Codex)

- Create/update `.github/workflows/deploy.yml`:
  - Convex deploy (staging/prod)
  - Firebase deploy (staging/prod)
  - EAS build (staging/prod)
  - Concurrency control per env
  - Use GitHub Environments + required secrets

4. Integrate changes (Codex)

    git status
    # merge/rebase as needed

5. Tier 1–2 validation (Codex)

    npm test
    # If apps have package-local scripts, run them in their directories (document exact commands when discovered).

6. Tier 2 manual smoke (human-in-the-loop, but specify exact steps)

- Manager app:
  - Navigate to auth screens; sign in/up; verify authenticated network call succeeds.
  - Drag a shipment card onto a driver card; confirm assignment; verify UI updates.
- Driver app:
  - Trigger POD capture; when far from destination, verify warning with distance/bearing + confirm-to-proceed.
  - Open navigation map; verify offline cache option works for a sample route (at least “download started/completed”).
- Live tracking:
  - Open LiveMapScreen; verify driver pins render, animate, and tapping shows driver details.

7. Tier 3 best-effort (Codex)

    npm run lint
    npm run typecheck

Stop/continue rule:

- If Tier 3 fails for unrelated repo issues and 30 minutes yields no new signal, accept Tier 1+2 as “done enough” and record the choice in `Decision Log`.

## Validation and Acceptance

Acceptance criteria (behavior-focused):

- Clerk auth:
  - Users can sign in/up and authenticated Convex calls succeed without manual token hacks.
- Live map:
  - Driver markers render on an interactive map, route overlays display, and tap interaction shows driver details.
- ORS tool:
  - Route distance uses real API calls with clear, typed errors on failure; traffic delay retrieval returns a usable value or a graceful “unavailable”.
- POD geofence:
  - When >100m away, app blocks/guards the action with a warning and requires explicit confirmation to proceed; distance/bearing displayed.
- Push notifications:
  - App registers for notifications and can receive at least one notification end-to-end on device.
- RAG seeding:
  - Knowledge docs can be seeded repeatably; embeddings stored; a query can retrieve seeded docs (even if only via a script/console proof).
- Offline tiles:
  - Route tile download/cache and a retry path exist; background sync does not crash the app.
- BYOK + rate limiting:
  - AI flows use company-provided key when present; otherwise fallback; execution enforces per-company limits with informative errors.
- CI/CD:
  - `.github/workflows/deploy.yml` is valid YAML and references correct steps/secrets for staged deploys and EAS builds.

## Idempotence and Recovery

- Scripts (RAG seeding, ORS testing) must be safe to re-run and should skip or upsert existing docs.
- Any schema changes must include safe migration strategy (Convex: additive fields preferred).
- CI workflow changes must be reversible by reverting the workflow file.

## Artifacts and Notes

- Keep short transcripts of:
  - ORS tool successful call and one error case.
  - RAG seeding summary (N docs inserted/updated).
  - Rate limit rejection example.
  - CI workflow lint/syntax check results (or `act` run, if used).

## Interfaces and Dependencies

- Maps: choose Mapbox OR Google Maps. Prefer whichever is already partially integrated in the repo; if neither, choose the one with least configuration overhead for Expo/React Native in this project (record the choice in `Decision Log`).
- Notifications: `expo-notifications` for client; Firebase Cloud Messaging for Android push delivery. Keep iOS APNs requirements documented for later.
- Routing: OpenRouteService; store API key in environment/secrets; implement retry/backoff for transient failures and explicit handling for rate-limit responses.
- Embeddings: `text-embedding-004` as specified by the task description; store vectors in `knowledge_docs` records.

## ExecPlan Revision Notes

- (append a short, timestamped note whenever this document changes)
- (2026-01-19) Updated delegation so Gemini CLI may use Convex MCP for UI-coupled `convex/*` changes; updated prompts and integration rules accordingly.
- (2026-01-19) Created `.agentos/plans/execplan-remaining-12-tasks-2026-01-19.md` as the active execution runbook (includes new umbrella review task `mklq2acvtvf` and Node 20 PATH workaround).
```
