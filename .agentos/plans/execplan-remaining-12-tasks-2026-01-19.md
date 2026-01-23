```md
# ExecPlan: Remaining 12 AgentOS Tasks (Execution + Integration)

This ExecPlan continues from `.agentos/plans/execplan-pending-11-tasks-2026-01-19.md` and adds the new umbrella review task `mklq2acvtvf`. It is the active runbook for finishing + validating the remaining work in this repo.

## Scope

Remaining pending AgentOS tasks (12):

- `mklkvlq0w7i` Clerk auth UI (Manager + Driver) + Convex JWT wiring + role-based UI
- `mklkvm9afk5` Live map integration (tracking + overlays + interactions)
- `mklkvmqbef9` OpenRouteService integration verification (distance + traffic delay + errors)
- `mklkvn8u8g6` POD geofence warning overlay (>100m, confirmation, distance/bearing)
- `mklkvpog2rq` Push notifications (expo-notifications + FCM)
- `mklkvq98xk7` CI/CD deploy workflow (staging + prod)
- `mklkvxsml34` RAG knowledge base seeding (knowledge_docs + embeddings)
- `mklkvy7wifv` Offline map tile caching (Driver navigation map)
- `mklkvymyiuv` BYOK in AI flows (company.aiConfig.customApiKey)
- `mklkvz37mnc` AI rate limiting (budget + hourly limits)
- `mklkvziz8uv` Drag-and-drop shipment assignment (Manager)
- `mklq2acvtvf` Review/integrate delegated work + fix tests + stabilize agent execution

## Current State (2026-01-19)

- Working tree is dirty with multi-area changes across `apps/*`, `convex/*`, `ai/*`, `.github/workflows/*`.
- Node resolution is unstable: the shell resolves `node` to `C:\nvm4w\nodejs\node.exe` (v25), which breaks some agent tooling (Gemini CLI ConPTY/node-pty crash). Node 20.11.1 exists at `C:\Users\Twisted\AppData\Local\nvm\v20.11.1\node.exe`.

## Execution Strategy

### 0) Safety rules

- Do not commit until Tier 1 tests pass (or a timeboxed decision is recorded).
- Keep changes minimal and focused; remove placeholder/debug UI before marking tasks complete.
- Prefer running all commands under Node 20 for stability (see next section).

### 1) Stabilize Node (mandatory)

For any automated agent or test command, prefix the session PATH so Node 20 is used:

```powershell
$env:Path="C:\Users\Twisted\AppData\Local\nvm\v20.11.1;$env:Path"
node -v
```

If `node -v` is not `v20.11.1`, stop and fix PATH ordering before continuing.

### 2) Review + reconcile delegated code (fast, human-readable)

Audit for correctness and remove placeholders:

- `apps/manager/src/screens/LiveMapScreen.tsx`: remove hardcoded/demo geometry and “offline caching not implemented” alerts; ensure map UX and data flow match requirements.
- Auth: verify Clerk `SignedIn`/`SignedOut` stacks and Convex authenticated client setup.
- POD: verify geofence warning is correct and does not block legitimate flows.
- Backend/AI: verify ORS client and tool behavior; confirm required env vars/docs/scripts are accurate.

### 3) Validation ladder (Codex-owned)

Tier 1 (must run):

```powershell
$env:Path="C:\Users\Twisted\AppData\Local\nvm\v20.11.1;$env:Path"
npm test
```

If failures exist:
- Fix “Flow syntax in tests” (`import typeof` / `typeof`) by ensuring any RN source files loaded by Vitest are transformed, or by mocking at the boundary (preferred).
- Fix “hook dispatcher null” by ensuring a single React copy resolves in tests (dependency alignment / module resolution).

Tier 2 (smoke checklist; device/human):
- Manager: sign in/up; authenticated Convex call succeeds.
- Manager: LiveMap shows driver pins and route overlay; tap shows details.
- Driver: POD geofence warning appears when far; confirmation flow works.

Tier 3 (best effort; timebox 30m):

```powershell
$env:Path="C:\Users\Twisted\AppData\Local\nvm\v20.11.1;$env:Path"
npm run lint
npm run type-check
```

### 4) Finish remaining unimplemented tasks (in priority order)

High first:
- ORS tool correctness + tests/scripts (`mklkvmqbef9`)
- Auth + Convex token wiring (`mklkvlq0w7i`)
- Live map correctness (no placeholders) (`mklkvm9afk5`)
- POD geofence correctness (`mklkvn8u8g6`)

Then:
- Push notifications (`mklkvpog2rq`)
- RAG seeding (`mklkvxsml34`)
- BYOK (`mklkvymyiuv`)
- Rate limiting (`mklkvz37mnc`)
- Drag-and-drop assignment (`mklkvziz8uv`)
- Offline tile caching (`mklkvy7wifv`)

CI/CD:
- `.github/workflows/deploy.yml` already exists in working tree; verify YAML + secrets gating and mark task complete (`mklkvq98xk7`).

## Delegation (optional; only after Node is stabilized)

Use agent specialization, but avoid re-running unstable CLIs until Node 20 is confirmed:

- Gemini CLI: UI tasks in `apps/*` and small UI-coupled `convex/*` via Convex MCP.
- Claude Code: `ai/*` and `convex/*` backend/AI tasks (BYOK, rate limiting, RAG, ORS verification).
- Codex: CI/CD + testing + integration.

## Completion Protocol

Only mark a task complete in AgentOS when:
- The feature matches the task description (no placeholders).
- Tier 1 `npm test` is green OR a timeboxed exception is recorded in the Decision Log with rationale and remaining failures listed.

## Decision Log

- (append timestamped decisions here)

## Progress Log

- (2026-01-19) Confirmed Node v25 from `C:\nvm4w\nodejs\node.exe` breaks Gemini CLI (ConPTY/node-pty). Established stable execution prefix: `$env:Path="C:\Users\Twisted\AppData\Local\nvm\v20.11.1;$env:Path"` (Node 20.11.1).
- (2026-01-19) Began Tier 1 stabilization for `apps/manager` Vitest: fixed react/react-test-renderer version skew by aligning app React to 19.2.3; added react-navigation mocks and simplified navigation test wrapper utilities.
- (2026-01-19) Test infra remains blocked: `@testing-library/react-native` currently loads TSX sources under Vitest with `SyntaxError: Cannot use import statement outside a module` (host-component-names.tsx), suggesting a deeper Vitest/Vite dep-optimizer configuration issue in this workspace.
- (2026-01-19) Reduced hardcoded multi-tenant demo assumptions: `convex/companies/getByUserId.ts` now also checks the `users` table (managers/admins), and Manager screens use `apps/manager/src/hooks/useCompany.ts` to source `companyId` (fallback remains `comp_demo123` until real provisioning exists).
```
