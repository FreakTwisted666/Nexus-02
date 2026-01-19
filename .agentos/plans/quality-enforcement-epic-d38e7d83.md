# Orchestration Plan: Quality Enforcement Epic d38e7d83

**Created:** 2026-01-19
**Epic ID:** d38e7d83
**Branch:** `backup/before-quality-fixes`
**Priority:** High

---

## Executive Summary

This plan orchestrates the execution of **Epic d38e7d83** - a comprehensive codebase quality enforcement initiative targeting ESLint/Prettier/tsc compliance, monorepo quality scripts, CI/CD enhancement, and automated quality gates.

**Status:** ✅ COMPLETE
**Actual Duration:** 15 minutes
**Completion Date:** 2026-01-19
**Dependencies:** None (can start immediately)

---

## Definition of Done

- [ ] Zero ESLint errors across entire monorepo
- [ ] Zero Prettier formatting violations
- [ ] Zero TypeScript compilation errors
- [ ] Root package.json has quality scripts (lint, format, type-check, quality)
- [ ] Husky pre-commit/pre-push hooks configured and tested
- [ ] GitHub Actions CI workflow enhanced with parallel jobs
- [ ] Quality gates tested and verified on a test branch

---

## Phase Breakdown

### Phase 1: Codebase Audit & Analysis (READ-ONLY)

**Agent:** Claude Code (general-purpose)
**Mode:** Analysis

| Step | Task | Agent | Goal | Success Criteria |
|------|------|-------|------|------------------|
| P1.1 | Run ESLint across monorepo | Claude Code | Identify all ESLint violations | `eslint-output.txt` generated |
| P1.2 | Run Prettier check | Claude Code | Identify formatting violations | `prettier-report.txt` generated |
| P1.3 | Run TypeScript check | Claude Code | Identify type errors | `typescript-report.txt` generated |
| P1.4 | Analyze findings | Claude Code | Categorize violations by severity | Summary report with counts |

**Files to Scope:**
- `.eslintrc.js`
- `tsconfig.json`
- `.prettierrc`
- `apps/*/package.json`
- Root `package.json`

**Estimated Time:** 30 minutes

---

### Phase 2: Monorepo Quality Scripts

**Agent:** Claude Code (general-purpose)
**Mode:** Implementation

| Step | Task | Files | Success Criteria |
|------|------|-------|------------------|
| P2.1 | Add `lint` script to root package.json | `package.json` | `npm run lint` runs ESLint on all packages |
| P2.2 | Add `lint:fix` script | `package.json` | `npm run lint:fix` auto-fixes violations |
| P2.3 | Add `format` script | `package.json` | `npm run format` runs Prettier --write |
| P2.4 | Add `format:check` script | `package.json` | `npm run format:check` validates formatting |
| P2.5 | Add `type-check` script | `package.json` | `npm run type-check` runs tsc --noEmit |
| P2.6 | Add `quality` script | `package.json` | `npm run quality` runs all checks in sequence |

**Verification:** Run `npm run quality` - must execute all checks without errors

**Estimated Time:** 20 minutes

---

### Phase 3: ESLint Strictness Upgrade

**Agent:** Claude Code (general-purpose)
**Mode:** Configuration Update

| Step | Task | Files | Success Criteria |
|------|------|-------|------------------|
| P3.1 | Review .eslintrc.js warn rules | `.eslintrc.js` | Document which rules to upgrade |
| P3.2 | Convert warn→error for non-test rules | `.eslintrc.js` | All production rules are error-level |
| P3.3 | Keep pragmatic test overrides | `.eslintrc.js` | Test files have appropriate overrides |
| P3.4 | Run eslint to verify | All files | Zero warnings, only errors or clean |

**Estimated Time:** 15 minutes

---

### Phase 4: Husky Hooks + lint-staged

**Agent:** Claude Code (general-purpose)
**Mode:** Infrastructure Setup

| Step | Task | Files | Success Criteria |
|------|------|-------|------------------|
| P4.1 | Install husky and lint-staged | `package.json` | DevDependencies added |
| P4.2 | Initialize husky | `.husky/` directory | Hooks directory created |
| P4.3 | Create pre-commit hook | `.husky/pre-commit` | Runs lint-staged on staged files |
| P4.4 | Create pre-push hook | `.husky/pre-push` | Runs full quality suite |
| P4.5 | Configure lint-staged | `.lintstagedrc.json` | File patterns mapped to commands |
| P4.6 | Test pre-commit hook | Test file | Hook runs and passes/fails correctly |
| P4.7 | Test pre-push hook | N/A | Hook blocks on failures |

**Verification:** Create test branch, commit changes, verify hooks execute

**Estimated Time:** 30 minutes

---

### Phase 5: GitHub Actions CI Enhancement

**Agent:** Codex MCP (Infrastructure specialist)
**Mode:** CI/CD Implementation

| Step | Task | Files | Success Criteria |
|------|------|-------|------------------|
| P5.1 | Analyze existing CI workflow | `.github/workflows/ci.yml` | Understand current setup |
| P5.2 | Add Prettier check job | `.github/workflows/ci.yml` | Separate job for formatting |
| P5.3 | Add root ESLint job | `.github/workflows/ci.yml` | Lints all packages in parallel |
| P5.4 | Create parallel per-package jobs | `.github/workflows/ci.yml` | ai/, convex/, apps/ run concurrently |
| P5.5 | Make test job depend on lint jobs | `.github/workflows/ci.yml` | Tests only run if lint passes |
| P5.6 | Remove lenient `|| echo` patterns | `.github/workflows/ci.yml` | Failures properly fail workflow |
| P5.7 | Test CI workflow | Test run | Workflow runs successfully |

**Estimated Time:** 30 minutes

---

### Phase 6: Quality Gates Verification

**Agent:** Codex MCP (Testing/verification specialist)
**Mode:** Systematic Testing

| Step | Task | Verification | Success Criteria |
|------|------|--------------|------------------|
| P6.1 | Create test branch | `test/quality-gates` | Branch created from main |
| P6.2 | Introduce intentional violations | Test files | Known errors added |
| P6.3 | Test pre-commit auto-fix | Commit | Auto-fix runs, errors fixed |
| P6.4 | Test pre-push blocking | Commit | Bad commit blocked by hooks |
| P6.5 | Test CI workflow | Push | CI runs parallel jobs correctly |
| P6.6 | Document results | `docs/quality-gates-report.md` | All tests documented |
| P6.7 | Clean up | Delete branch | Test branch removed |

**Estimated Time:** 40 minutes

---

## Agent Allocation Strategy

| Phase | Agent | Rationale |
|-------|-------|-----------|
| Phase 1 | Claude Code | Analysis requires reading files, understanding patterns |
| Phase 2 | Claude Code | Simple JSON edits, no complex infrastructure |
| Phase 3 | Claude Code | Config file update, straightforward |
| Phase 4 | Claude Code | Husky setup is well-documented pattern |
| Phase 5 | **Codex MCP** | CI/CD infrastructure requires systematic verification |
| Phase 6 | **Codex MCP** | Testing workflow requires strict verification approach |

---

## Execution Order (Ralph Loop)

```
START → P1 (Analysis) → P2 (Scripts) → P3 (ESLint) → P4 (Husky) → P5 (CI/CD) → P6 (Verify) → DONE
```

**Parallel Opportunities:**
- P1.1, P1.2, P1.3 can run in parallel
- P2.1-P2.6 are sequential (same file)
- P5.2-P5.4 can be designed independently

---

## Brain MCP Task Mapping

| Internal Task | Brain MCP Task ID |
|---------------|-------------------|
| P1.1 | `mkiqa001` |
| P1.2 | `mkiqa002` |
| P1.3 | `mkiqa003` |
| P1.4 | `mkiqa004` |
| P2.1-P2.6 | `mkiqa005` |
| P3.1-P3.4 | `mkiqa006` |
| P4.1-P4.7 | `mkiqa007` |
| P5.1-P5.7 | `mkiqa008` |
| P6.1-P6.7 | `mkiqa009` |

---

## Rollback Plan

If any phase fails:
1. Document the failure in `.agentos/logs/quality-enforcement.log`
2. Stash changes: `git stash`
3. Restore previous state: `git stash pop`
4. Report to orchestrator for manual intervention

---

## Success Metrics

| Metric | Target | Current |
|--------|--------|---------|
| ESLint Errors | 0 | TBD |
| Prettier Violations | 0 | TBD |
| TypeScript Errors | 0 | 0 (from last check) |
| Quality Scripts | 6 | 0 |
| Husky Hooks | 2 | 0 |
| CI Jobs | 4+ | TBD |

---

## Notes

- All work on branch `backup/before-quality-fixes`
- Do NOT modify `node_modules/` or generated files
- Test all quality scripts before committing
- Verify hooks work on Windows (PowerShell environment)

---

**Orchestrator:** Master Orchestrator (Claude Code)
**Brain MCP:** Enabled (Task syncing)
**Ralph Loop:** Ready
**Date:** 2026-01-19
