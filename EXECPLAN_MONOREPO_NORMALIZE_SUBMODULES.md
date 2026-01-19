```md
# Normalize monorepo: remove stale submodule gitlinks (apps/manager, apps/driver)

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`, `Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds.

Maintain this document in accordance with `PLANS.md` from the repository root.

## Purpose / Big Picture

After this change, `apps/manager` and `apps/driver` behave like normal folders in a single monorepo (not git submodules). This eliminates “invalid submodule” states, makes `git status` sane, and allows normal branching/PR workflows without submodule init/update steps.

You can see it working when:
1) `git ls-tree HEAD apps/manager apps/driver` no longer shows mode `160000` entries (gitlinks).
2) `git submodule status` prints nothing and exits successfully.
3) `git status` shows `apps/manager` and `apps/driver` as normal tracked content (not deleted submodules + added files).

## Progress

- [x] (2026-01-19T18:33Z) Confirm whether `apps/manager` and `apps/driver` should be submodules or normal folders; record decision and rationale.
- [x] (2026-01-19T18:34Z) Detect and remove any nested git metadata (`apps/*/.git`, `.git/modules/apps/*`) left over from prior submodule configuration (none present).
- [x] (2026-01-19T18:38Z) Convert gitlinks to normal directories in the index (stage submodule deletions and add full app directories as normal tracked content).
- [x] (2026-01-19T18:39Z) Validate repo git state: `git submodule status` is clean/no-op; `git status` shows normal staged adds (apps content) plus staged submodule deletions.
- [ ] (2026-01-19T18:39Z) Finalize by committing the staged changes so `HEAD` no longer contains `160000` gitlinks.

## Surprises & Discoveries

- Observation: In `HEAD`, `apps/manager` and `apps/driver` appear as git submodules (mode `160000` gitlinks), but `.gitmodules` is missing and the working tree contains full directories.
  Evidence: `git ls-tree HEAD apps/manager apps/driver` prints `160000 commit ... apps/manager` and `160000 commit ... apps/driver`.
- Observation: After staging the conversion, git reports both submodules as deleted and the full app directory contents as added.
  Evidence: `git diff --cached` includes `Submodule apps/driver ... (submodule deleted)` and `Submodule apps/manager ... (submodule deleted)`, plus many `A apps/...` entries.

## Decision Log

- Decision: Treat `apps/manager` and `apps/driver` as normal monorepo packages, not submodules.
  Rationale: Repo behavior, AgentOS work, and package layout assume npm workspace packages under `apps/*`. Submodules introduce extra init/update steps and break local edits if `.gitmodules` is missing/stale.
  Date/Author: 2026-01-19 / Codex

## Outcomes & Retrospective

At completion, summarize:
- Whether submodules were removed or re-established.
- What commands were required to recover from stale `.git/modules/*` state.
- Any changes needed in CI or developer onboarding.

## Context and Orientation

This repository is intended to be a monorepo with:
- `apps/manager/` (Expo React Native app)
- `apps/driver/` (Expo React Native app)
- `convex/` (Convex backend)
- `ai/` (Genkit flows/tools)

Git “submodules” are a feature where a folder in a repo is tracked as a pointer (“gitlink”) to another repo commit. That gitlink is stored with mode `160000`. Submodules usually have a `.gitmodules` file at the root describing submodule URLs/paths, and git stores additional metadata in `.git/modules/<path>/`.

When `.gitmodules` is missing or submodule metadata is stale, git can show:
- “submodule invalid”
- folders appearing as deleted submodules plus lots of added files
- `git submodule` commands failing or returning confusing output

## Repo Constraints

- OS/shell: Windows PowerShell (use `;` for chaining).
- Package manager: npm workspaces.
- Known gotcha: React Native + Vitest can be sensitive to Node versions; if tests fail under Node `v25`, switch to Node `20.11.1` per `.nvmrc` and `.node-version`.

## Git State and Recovery

Expected starting point:
- `git ls-tree HEAD apps/manager apps/driver` shows mode `160000` entries (gitlinks).
- Working tree has full app directories present.

Rollback strategy:
- If you make the working tree worse, you can return to a clean slate with:

    git reset --hard
    git clean -fdx

  Warning: this deletes untracked files (including local `.env` files); back them up first.

## Minimum Working Demo

From repo root (PowerShell):

    git submodule status
    git ls-tree HEAD apps/manager apps/driver
    git status

Success criteria:
- `git submodule status` outputs nothing (and no errors).
- `git ls-tree HEAD apps/manager apps/driver` shows normal file modes (not `160000`).
- `git status` shows a normal set of changes (or clean), without “deleted submodule” entries.

## Plan of Work

1) Confirm intent (submodules vs monorepo folders).
2) If monorepo folders: remove gitlinks and stale submodule metadata, then re-add directories as normal tracked content.
3) Validate git state and (best-effort) targeted package checks.

## Concrete Steps

Run all commands from the repository root.

### 0) Inspect current state (signal gathering)

    git ls-tree HEAD apps/manager apps/driver
    git submodule status
    git config -f .git/config --get-regexp '^submodule\\.'  # may be empty
    Test-Path apps/manager/.git
    Test-Path apps/driver/.git
    Test-Path .git/modules/apps/manager
    Test-Path .git/modules/apps/driver

### 1) Remove cached gitlinks (convert from submodules to normal folders)

If `git ls-tree` shows `160000`, remove the gitlink entries from the index:

    git rm -f --cached apps/manager
    git rm -f --cached apps/driver

Do NOT delete the working tree directories when prompted; if git offers to remove files, stop and verify you used `--cached`.

### 2) Remove stale submodule metadata (if present)

If these exist, remove them:

    Remove-Item -Recurse -Force .git\modules\apps\manager -ErrorAction SilentlyContinue
    Remove-Item -Recurse -Force .git\modules\apps\driver -ErrorAction SilentlyContinue

Also clean any submodule config entries, if present:

    git config -f .git/config --remove-section submodule.apps/manager 2>$null
    git config -f .git/config --remove-section submodule.apps/driver 2>$null

### 3) Add the app directories back as normal tracked content

    git add apps/manager
    git add apps/driver

### 4) Validate git state (Tier 1)

    git submodule status
    git status

Expected: `git submodule status` prints nothing; `git status` shows regular file changes under the apps (not “deleted: apps/manager” as a single entry).

### 5) Targeted package validation (Tier 2, best effort)

If you have Node 20 installed (recommended for RN tests):

    node -v

Then:

    cd apps/manager
    npm test --silent

    cd ..\\driver
    npm test --silent

If `npm test` is not configured, substitute:

    npx vitest run

Stop/continue rule: If test harness issues consume more than 30 minutes without producing new signal (e.g., same transform/mocking failures), record the failure signature in `Surprises & Discoveries`, and accept Tier 1 (git-state normalization) as the completion criterion for this plan.

## Validation and Acceptance

Acceptance requires:
- Git no longer treats `apps/manager` and `apps/driver` as submodules (no `160000` gitlinks in `HEAD` after changes are committed).
- `git submodule status` is clean/no-op.
- No nested `.git` folders exist inside `apps/manager` or `apps/driver`.

## Idempotence and Recovery

- Steps 0–4 are safe to re-run; they should converge to the same state.
- If the working tree gets messy, use the rollback commands in `Git State and Recovery`.

## Artifacts and Notes

Record here:
- The exact `git ls-tree` output before/after.
- Any `Remove-Item` failures (e.g., permission issues).
- Any nested repo detection (presence of `apps/*/.git`).
- Current staged submodule conversion evidence (2026-01-19T18:39Z):

    Submodule apps/driver 5855e55...0000000 (submodule deleted)
    Submodule apps/manager 890da0f...0000000 (submodule deleted)

## Interfaces and Dependencies

No new runtime dependencies. This plan only changes git tracking for existing directories and optionally runs existing tests.

---

Revision note (2026-01-19 / Codex): Created to address stale submodule gitlinks for `apps/manager` and `apps/driver` in a monorepo setup and document safe recovery steps on Windows PowerShell.
```
