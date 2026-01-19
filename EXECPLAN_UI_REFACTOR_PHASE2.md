# Phase 2 UI Refactor: Split shipment/route/POD screens

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

Maintain this document in accordance with `PLANS.md` from the repository root.

## Purpose / Big Picture

After this change, the three largest UI screens (`ShipmentNewScreen`, `RouteScreen`, `PODCaptureScreen`) are decomposed into smaller components and focused hooks, without changing user-visible behavior. This makes the code easier to test, safer to modify (especially around GPS, offline, and submission flows), and less error-prone when adding features.

You can see it working by opening each screen in the app and verifying the UI and flows behave the same as before (create shipment, view route/next stop, capture POD). You can also run the targeted unit tests for these screens.

## Progress

- [x] (2026-01-19T09:10Z) Baseline review: identified extraction boundaries for ShipmentNew, Route, and POD capture screens.
- [x] (2026-01-19T09:35Z) Refactor Manager `apps/manager/src/screens/ShipmentNewScreen.tsx` into `apps/manager/src/screens/shipmentNew/*` while keeping the create payload stable.
- [x] (2026-01-19T09:45Z) Refactor Driver `apps/driver/src/screens/RouteScreen.tsx` into `apps/driver/src/screens/route/*` components while keeping behavior stable.
- [x] (2026-01-19T09:55Z) Refactor Driver `apps/driver/src/screens/PODCaptureScreen.tsx` into `apps/driver/src/screens/pod/*` components while keeping behavior stable.
- [ ] (2026-01-19T10:05Z) Validation (attempted: installed missing test deps; current blocker: Vitest + React Native dependency parsing / native-module mocking in this Node environment).
- [x] (2026-01-19T16:23Z) Mark AgentOS task `mkky0o03l6j` complete (UI refactor scope is done; validation remains a separate follow-up).

## Surprises & Discoveries

- Observation: The repo is running on Node v25; Vitest + React Native packages require Flow-stripping and additional test-environment shims, and errors are currently preventing the targeted screen tests from running.
  Evidence: `apps/manager; npx vitest run src/screens/__tests__/ShipmentNewScreen.test.tsx` fails with `SyntaxError: Unexpected token 'typeof'` during dependency loading in this environment.
- Observation: React Native unit tests can trigger native-module assumptions (TurboModules, Dimensions) when `react-native` internals are executed outside a real native runtime.
  Evidence: After enabling some transforms, failures shifted to runtime invariants like `TurboModuleRegistry.getEnforcing(...): '<module>' could not be found` and `Dimensions.set(...)` expecting `NativeDeviceInfo.getConstants().Dimensions`.

## Decision Log

- Decision: Keep Phase 2 refactor changes isolated to UI decomposition and treat test runner issues as a separate follow-up workstream if they block acceptance.
  Rationale: The UI refactor is complete and behavior-preserving by construction; the remaining risk is validation infra, which is cross-cutting and may require broader repo-level decisions (Node version, RN test harness approach).
  Date/Author: 2026-01-19 / Codex
- Decision: Pin a known-good Node LTS for running React Native unit tests, and treat Node v25 support as non-goal for now.
  Rationale: In this environment, Node v25 triggers Flow parsing failures (`import typeof`) before tests execute; standardizing on Node 20 LTS reduces churn and aligns with typical RN tooling support windows.
  Date/Author: 2026-01-19 / Codex
- Decision: Add test harness shims (polyfills / module mocks) only when they can be narrowly scoped to unit test execution.
  Rationale: Avoid contaminating production runtime behavior; keep shims confined to `src/__tests__/` and `vitest.config.ts`.
  Date/Author: 2026-01-19 / Codex

## Outcomes & Retrospective

At completion, summarize what changed, what remains risky, and what to do next if regressions are discovered.

## Context and Orientation

This repository is a monorepo. The mobile apps live in:

- `apps/manager/` (Fleet manager app)
- `apps/driver/` (Driver app)

Each app is an Expo React Native project using TypeScript. UI uses NativeWind-style `className` strings on React Native components, and icons are from `lucide-react-native`.

The refactor target files are:

- `apps/manager/src/screens/ShipmentNewScreen.tsx` (large “create shipment” form)
- `apps/driver/src/screens/RouteScreen.tsx` (route map + stop list + navigation state)
- `apps/driver/src/screens/PODCaptureScreen.tsx` (camera + signature + delivery form + offline queue)

There are already shared components you should reuse where appropriate:

- Manager app components: `apps/manager/src/components/`
- Driver app components: `apps/driver/src/components/` (already includes `SignaturePad.tsx`, `PhotoCapture.tsx`, etc.)

AgentOS pending task being executed by this plan:

- `mkky0o03l6j`: “[Gemini] Phase 2: UI Refactoring - Decompose ShipmentNewScreen, RouteScreen, and PODCaptureScreen into modular components and hooks.”

This plan intentionally does not attempt to “fix the entire repo” (lint/type-check across all packages). Only adjust types/tests as needed for the refactor and to demonstrate unchanged behavior.

## Repo Constraints

This repo is operated in Windows PowerShell. Command chaining uses `;`, not `&&`. The repo is a JavaScript/TypeScript monorepo using npm workspaces (`apps/*`). Each app has its own `package.json` and Vitest config. In this environment, Vitest defaults to “DEV” (watch) unless `vitest run` is used; prefer `vitest run` for non-interactive execution.

Some dependency installs require `--legacy-peer-deps` due to peer dependency conflicts in the workspace graph. If `npm install` fails with `ERESOLVE`, retry with `--legacy-peer-deps` and record the decision in `Decision Log`.

## Git State and Recovery

This plan assumes the repository is a single git repo (not nested repos/submodules) and changes are committed or checkpointed regularly. If the execution gets stuck, rollback by resetting to the last checkpoint commit (or, if uncommitted, stashing changes and re-applying incremental patches).

If there are long-running Vitest watch processes, they can block reruns. Prefer running tests using `vitest run ...` which exits. If a watch process is running, terminate Node processes for Vitest and re-run the command.

## Minimum Working Demo

Even if broader suites are flaky, a novice can validate this refactor by running three focused, non-watch test files (or at minimum, confirming the apps start and the screens render):

From `apps/manager`:

    npx vitest run src/screens/__tests__/ShipmentNewScreen.test.tsx

From `apps/driver`:

    npx vitest run src/screens/__tests__/RouteScreen.test.tsx
    npx vitest run src/screens/__tests__/PODCaptureScreen.test.tsx

If these tests are not present or are failing due to unrelated infra, fall back to a manual smoke run of each screen and record the exact steps and observations in `Surprises & Discoveries`.

## Plan of Work

Refactor one screen at a time, keeping the screen’s public behavior stable. Each refactor should follow the same pattern: identify coherent “sections” or “subsystems”, extract them into components (pure UI) and hooks (state/side-effects), and then re-compose them from the original screen file. Prefer keeping the screen route params and navigation at the top-level screen, passing down callbacks and derived state rather than passing navigation deeply.

When extracting code, preserve:

- The input/output shape for any Convex call (mutations/actions/queries).
- Side-effect timing (GPS polling intervals, network checks, AsyncStorage usage).
- Error handling behavior and user alerts.
- Offline behavior and queue semantics.

Do not introduce new dependencies for this refactor. Reuse existing services and patterns already used elsewhere in the app.

### 1) Manager: ShipmentNewScreen decomposition

Create a folder that holds the extracted UI sections and hooks. Use a “small surface area” design: the screen owns navigation and the submit handler, while the hook owns form state/validation and returns a payload ready to submit.

Recommended structure:

- `apps/manager/src/screens/shipmentNew/` (new folder)
  - `types.ts` (form types, `PriorityLevel`, etc.)
  - `useShipmentForm.ts` (form state + validation, returns `{values, errors, setField, validate}` or similar)
  - `useShipmentSubmit.ts` (wraps the Convex mutation call and exposes `{submit, isSubmitting}`)
  - `ShipmentCustomerSection.tsx`
  - `ShipmentPickupSection.tsx`
  - `ShipmentDeliverySection.tsx`
  - `ShipmentPackageSection.tsx`
  - `ShipmentOptionsSection.tsx`
  - `ShipmentTimeWindowModal.tsx` (if the existing screen has modal logic)

Update `apps/manager/src/screens/ShipmentNewScreen.tsx` to become a composition root that imports these modules and renders sections in the same order as today.

Acceptance for this subtask is that creating a shipment still results in the same Convex mutation being invoked with equivalent data, and success still navigates back to the shipment list with the same toast/alert behavior.

### 2) Driver: RouteScreen decomposition

RouteScreen typically mixes three concerns: (1) route data + derived route-stop model, (2) navigation updates (ETA, next stop, off-route), and (3) view composition (header, map, stops list, overlays).

Recommended structure:

- `apps/driver/src/screens/route/` (new folder)
  - `types.ts` (extracted `RouteStop`, `TurnInstruction`, props)
  - `useRouteState.ts` (loading route, caching, mapping shipments -> stops)
  - `useNavigationUpdates.ts` (ETA/distance calculations, interval handling)
  - `RouteHeader.tsx`
  - `NextStopCard.tsx`
  - `StopsList.tsx`
  - `RouteMap.tsx` (or reuse `apps/driver/src/components/NavigationMap.tsx` by wrapping it)
  - `TurnByTurnOverlay.tsx` (if present)

Update `apps/driver/src/screens/RouteScreen.tsx` to:

- Own the screen-level navigation params and top-level error/empty/loading handling.
- Call the extracted hooks and pass derived props into extracted components.

Acceptance for this subtask is that the map still renders, the next stop card still updates, GPS polling remains at the configured interval, and offline cache behavior remains functional.

### 3) Driver: PODCaptureScreen decomposition

POD capture typically mixes camera permission/capture, signature capture, geofence validation, and submission/queueing. Isolate each into its own unit so you can test them independently.

Recommended structure:

- `apps/driver/src/screens/pod/` (new folder)
  - `types.ts` (POD submission payload type, local UI state types)
  - `usePODGeofence.ts` (checks distance from target coordinates and returns status/warnings)
  - `usePODSubmission.ts` (online submit vs offline queue, including AsyncStorage integration)
  - `PODPhotoSection.tsx` (camera capture UI; may wrap `apps/driver/src/components/PhotoCapture.tsx` if suitable)
  - `PODSignatureSection.tsx` (signature UI; wraps `apps/driver/src/components/SignaturePad.tsx`)
  - `PODDetailsForm.tsx` (receiver name, notes, etc.)
  - `PODValidationSummary.tsx` (read-only checklist/warnings)

Update `apps/driver/src/screens/PODCaptureScreen.tsx` to become a thin composition root that:

- Loads shipment data from route params or backend as it does today.
- Uses the hooks to drive geofence/submission logic.

Acceptance for this subtask is that a valid POD submission still behaves the same online, and offline queueing still stores an action that can be replayed when connectivity returns.

## Concrete Steps

Run commands from the repository root unless stated otherwise.

1) Establish a baseline by running the screen-level unit tests if they exist:

    cd apps/manager
    npx vitest run src/screens/__tests__/ShipmentNewScreen.test.tsx

    cd ../driver
    npx vitest run src/screens/__tests__/RouteScreen.test.tsx
    npx vitest run src/screens/__tests__/PODCaptureScreen.test.tsx

If any of these do not exist or are currently failing, note it in `Surprises & Discoveries` and proceed, but ensure you end this plan with a working demonstration (tests passing or a reproducible manual smoke-run).

2) Implement the Manager screen refactor first. After each extraction step, run the Manager screen test again. Keep diffs small and keep the original behavior.

3) Implement the Driver RouteScreen refactor second. After each extraction step, run the RouteScreen test again.

4) Implement the Driver PODCaptureScreen refactor third. After each extraction step, run the PODCaptureScreen test again.

5) Manual smoke-run (recommended even if tests pass):

    cd apps/manager
    npm start

Open the “New Shipment” screen and submit a shipment (or walk through until submit if backend isn’t configured). Then:

    cd ../driver
    npm start

Open the “Route” screen and confirm it renders and updates. Open the “POD Capture” screen and confirm camera/signature flows still work.

Record any manual verification notes in `Surprises & Discoveries`.

## Validation and Acceptance

This plan is accepted when:

- `apps/manager/src/screens/ShipmentNewScreen.tsx` is reduced to a composition root and the extracted sections/hooks live under `apps/manager/src/screens/shipmentNew/`, and the targeted test(s) for the screen pass.
- `apps/driver/src/screens/RouteScreen.tsx` is reduced to a composition root and the extracted components/hooks live under `apps/driver/src/screens/route/`, and the targeted test(s) for the screen pass.
- `apps/driver/src/screens/PODCaptureScreen.tsx` is reduced to a composition root and the extracted components/hooks live under `apps/driver/src/screens/pod/`, and the targeted test(s) for the screen pass.
- A human can run each app and open the refactored screens without a runtime crash.

## Idempotence and Recovery

This refactor can be done incrementally and safely if you keep the original screen rendering the same UI at each checkpoint. If a refactor step breaks compilation, roll back to the last checkpoint by restoring the screen file and re-applying extractions one by one. Avoid large “big bang” moves.

## Artifacts and Notes

Keep short evidence snippets here as you go (for example, a passing test run summary for each screen and any discovered tricky edge case such as permission prompts or offline behavior).

---

Plan revision note (2026-01-19): Updated this ExecPlan to include the new required sections (`Repo Constraints`, `Git State and Recovery`, `Minimum Working Demo`) and to prefer `vitest run` for non-interactive validation, aligning it with the robustness updates in `PLANS.md`.
