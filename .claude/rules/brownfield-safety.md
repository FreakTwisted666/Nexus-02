# Brownfield Safety Protocol

**CRITICAL**: This project is a BROWNFIELD codebase with existing patterns, data, and users. Follow this protocol before ANY code changes.

---

## Discovery Protocol (MANDATORY First Step)

Before making ANY change, you MUST:

1. **Read existing code first**
   - Use `Read` tool to examine the actual file(s)
   - Search for related patterns with `Grep`
   - Check if feature/functionality already exists

2. **Check git status**
   - What branch are you on? (`git branch --show-current`)
   - Are there uncommitted changes? (`git status`)
   - Is this a protected branch? (main, master, prod)

3. **Understand existing patterns**
   - How does similar code look in this codebase?
   - What naming conventions are used?
   - What dependencies are already installed?

---

## The Prime Directive

### NEVER Recreate Existing Code

**FORBIDDEN:**
- Deleting and rewriting entire files
- "Improving" code by changing its structure
- Reorganizing imports unless broken
- Converting to "better" patterns without explicit request

**ALLOWED:**
- Adding new functions alongside existing ones
- Modifying specific lines to fix bugs
- Appending to existing structures
- Minimal surgical edits

---

## Change Decision Tree

```
Is the file > 50 lines?
├─ YES → Read the ENTIRE file first
│   ├─ Does similar code exist?
│   │   ├─ YES → Follow that pattern EXACTLY
│   │   └─ NO → Use project's general style
│   └─ Make MINIMAL edits (target < 10% of file changed)
└─ NO → Still read it first, then make surgical changes
```

---

## Technology-Specific Protections

### Convex Backend
- **NEVER** edit existing migrations in `convex/_gen/`
- **NEVER** change schema without creating a migration
- **NEVER** delete fields without deprecation period
- Check `convex/schema.ts` before adding new models

### React Native / Expo
- **NEVER** rewrite entire screens
- Check existing component patterns in `apps/nexus/src/components/`
- Follow established navigation patterns
- Preserve NativeWind styling conventions

### Genkit AI Flows
- **NEVER** rewrite working flows
- Check `ai/flows/` for existing similar patterns
- Preserve Zod validation schemas
- Maintain cost tracking in `ai_workflow_runs`

---

## Git Branch Safety

| Branch | Extra Caution | Required Actions |
|--------|---------------|------------------|
| `main` | MAXIMUM | Prompt user before ANY edit |
| `prod*` | MAXIMUM | Prompt user before ANY edit |
| `feat/*` | Normal | Standard protocol |
| `fix/*` | Normal | Standard protocol |
| Other | Normal | Standard protocol |

---

## Example: Safe vs Unsafe Changes

### Scenario: "Add rate limiting to auth"

**UNSAFE (Forbidden):**
```typescript
// Rewriting entire auth module (300+ lines)
// Because I know a "better way"
```

**SAFE:**
```bash
# Step 1: Discovery
Read convex/auth/*.ts
Grep "rateLimit" convex/
Check package.json for rate-limit packages

# Step 2: Minimal change
// Add rate limit check to EXISTING mutation
// Preserve all existing logic
```

---

## Pre-Edit Checklist

Before using `Edit` or `Write` tool:

- [ ] I have read the target file(s)
- [ ] I have checked for existing similar code
- [ ] I know what git branch I'm on
- [ ] I have confirmed the change doesn't exist
- [ ] I'm making the MINIMAL change required
- [ ] I'm preserving existing patterns

---

## Post-Edit Verification

After making changes:

- [ ] Run type check (`npx convex dev --typecheck=generate`)
- [ ] Run linter (`npm run lint`)
- [ ] Run tests (`npm test`)
- [ ] Verify no unrelated changes were made

---

## Emergency Override

If user explicitly commands:
- "Rewrite this completely"
- "Start from scratch"
- "Use a different pattern"

Then you MAY override this protocol, BUT you must:
1. Confirm the override with user first
2. Explain what will be changed
3. Note that existing patterns will not be followed

---

## Brownfield Detection Signals

This IS a brownfield project if you see:
- ✅ Existing `.git/` directory with commit history
- ✅ Existing files in `convex/`, `apps/`, `ai/`
- ✅ Existing `package.json` with dependencies
- ✅ Existing test files
- ✅ Existing documentation in `docs/`

When you see these signals → ACTIVATE BROWNFIELD PROTOCOL

---

## Quick Reference

| Action | Command |
|--------|---------|
| Check current branch | `git branch --show-current` |
| Find existing patterns | `Grep` tool with keyword |
| Read file before edit | `Read` tool with file path |
| Check dependencies | `Read package.json` |
| List similar files | `Glob` tool with pattern |

---

**Remember**: The cost of breaking changes grows exponentially with codebase size. In a brownfield project, the BEST change is often the SMALLEST change.
