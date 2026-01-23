# Claude Code Hook System

## Overview

A lightweight, Python-based hook system for Claude Code that provides automated type checking and duplicate code detection.

**Current Version**: 3.0.0
**Last Updated**: January 16, 2026

---

## Hook Files

### Core Hooks

| Hook | Purpose | Trigger |
|------|---------|---------|
| **PostToolUse.py** | Orchestrates sub-hooks for TypeScript, ESLint, NEXUS validation, and duplicate checking | After any tool execution |
| **ts-checker.py** | Runs TypeScript type checking via `tsc --noEmit` | After Write/Edit on .ts/.tsx files |
| **eslint-checker.py** | Runs ESLint for code quality and style | After Write/Edit on .ts/.tsx/.js/.jsx files |
| **nexus-validator.py** | Enforces NEXUS Fleet Management coding standards | After Write/Edit on .ts/.tsx/.js/.jsx files |
| **dedupe-checker.py** | Detects duplicate code patterns in new code | After Write on .ts/.tsx/.js/.jsx files |
| **SubagentStart.py** | Logs subagent launch events | When a subagent starts |
| **SubagentStop.py** | Logs subagent completion events | When a subagent stops |

---

## TypeScript Type Checker

The `ts-checker.py` hook runs `tsc --noEmit` after TypeScript file edits to detect type errors.

**Features:**
- Automatically finds `tsconfig.json` by searching upward from the edited file
- Parses `tsc` output and extracts error details (file, line, column, code, message)
- Returns structured JSON response with all type errors
- Logs results to `~/.claude/logs/ts-checker.log`

**Example Error Response:**
```json
{
  "success": false,
  "hook": "ts-checker",
  "has_errors": true,
  "error_count": 1,
  "errors": [
    {
      "file": "src/components/Button.tsx",
      "line": 42,
      "column": 5,
      "code": "TS2322",
      "message": "Type 'string' is not assignable to type 'number'"
    }
  ]
}
```

---

## Duplicate Code Detector

The `dedupe-checker.py` hook analyzes new code for potential duplicates with existing code.

**Features:**
- Extracts function definitions from new and existing code
- Calculates similarity ratios for function names and bodies
- Scans project directory (excluding node_modules, dist, build, etc.)
- Returns suggestions for reusing existing functions

**Example Duplicate Response:**
```json
{
  "success": false,
  "hook": "dedupe-checker",
  "has_duplicates": true,
  "duplicate_count": 1,
  "duplicates": [
    {
      "new_function": "fetchUser",
      "new_line": 15,
      "existing_file": "src/api/queries.ts",
      "existing_function": "getUserById",
      "existing_line": 42,
      "name_similarity": 0.33,
      "body_similarity": 0.92,
      "suggestion": "Reuse existing getUserById() in src/api/queries.ts instead of creating fetchUser()"
    }
  ]
}
```

---

## NEXUS Fleet Management Validator

The `nexus-validator.py` hook enforces NEXUS Fleet Management coding standards across all code modifications.

**Features:**
- Validates against critical NEXUS standards (blocking violations)
- Checks for contextual patterns (Convex, Genkit, Mobile apps)
- Returns structured JSON response with violations and warnings
- Logs results to `~/.claude/logs/nexus-validator.log`

### Critical Violations (Blocking)

| Rule | Code | Description |
|------|------|-------------|
| `no-var` | VAR_KEYWORD | Forbidden `var` keyword - must use `const` or `let` |
| `no-any` | ANY_TYPE | Forbidden `any` type - use explicit types or `unknown` |
| `no-ts-ignore` | TS_IGNORE | `@ts-ignore` requires justification |
| `genkit-zod` | GENKIT_ZOD | Genkit flows must have Zod schemas |

### Warnings (Non-Blocking)

| Context | Code | Description |
|---------|------|-------------|
| **Convex** | COMPANY_ID | Queries must filter by `companyId` (multi-tenancy) |
| **Convex** | AUDIT_LOG | Mutations should call `logAudit()` |
| **Genkit** | GENKIT_LOG | AI calls should log to `ai_workflow_runs` |
| **Mobile** | INLINE_STYLE | Use NativeWind `className` instead of `style={{}}` |
| **Mobile** | LUCIDE_IMPORT | Import from `lucide-react-native` when using icons |

**Example Response:**
```json
{
  "success": false,
  "hook": "nexus-validator",
  "file_path": "convex/shipments.ts",
  "has_violations": true,
  "has_warnings": true,
  "violation_count": 2,
  "warning_count": 1,
  "violations": [
    {
      "line": 15,
      "code": "ANY_TYPE",
      "message": "Forbidden 'any' type. Use explicit type or 'unknown'."
    },
    {
      "line": 0,
      "code": "GENKIT_ZOD",
      "message": "Genkit flow missing Zod schema for input/output validation."
    }
  ],
  "warnings": [
    {
      "line": 0,
      "code": "AUDIT_LOG",
      "message": "Mutation detected without audit logging call (logAudit)."
    }
  ]
}
```

---

## Configuration

### Project Settings

Located at: `C:\Users\Twisted\Desktop\Nexus-02\.claude\settings.json`

The `hooks` key in project settings configures hook execution:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "command",
            "command": "python \"$CLAUDE_PROJECT_DIR/.claude/hooks/PostToolUse.py\"",
            "timeout": 15
          }
        ]
      }
    ],
    "SubagentStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "python \"$CLAUDE_PROJECT_DIR/.claude/hooks/SubagentStart.py\"",
            "timeout": 10
          }
        ]
      }
    ],
    "SubagentStop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "python \"$CLAUDE_PROJECT_DIR/.claude/hooks/SubagentStop.py\"",
            "timeout": 10
          }
        ]
      }
    ]
}
```

---

## Log Files

| Log File | Purpose |
|----------|---------|
| `~/.claude/logs/tool-usage.jsonl` | Tool usage tracking with hook results |
| `~/.claude/logs/ts-checker.log` | TypeScript type check results |
| `~/.claude/logs/dedupe-checker.log` | Duplicate code detection results |
| `~/.claude/logs/subagents.log` | Subagent lifecycle events |

---

## Requirements

### For TypeScript Type Checker
- `tsc` must be available in PATH (install via `npm install -g typescript`)
- Project must have a `tsconfig.json` file

### For Duplicate Code Detector
- None (pure Python implementation)

---

## Troubleshooting

### TypeScript Checker Not Running
1. Verify `tsc` is in PATH: `tsc --version`
2. Ensure `tsconfig.json` exists in your project
3. Check logs: `~/.claude/logs/ts-checker.log`

### Duplicate Checker Not Running
1. Verify the file being written is a .ts, .tsx, .js, or .jsx file
2. Check logs: `~/.claude/logs/dedupe-checker.log`
3. Ensure project is not excluded (node_modules, dist, build, etc.)

### Hook Timeout Errors
1. Increase timeout in `hooks.json` (default is 15 seconds for PostToolUse)
2. Large projects may require more time for duplicate scanning

---

## Example Workflow

```
1. User: "Create a new function to fetch user data"
2. Claude: Writes src/api/fetchUser.ts (Write tool)
3. PostToolUse.py hook runs
   ├─> ts-checker.py: No type errors found
   └─> dedupe-checker.py: Found similar function getUserById() in src/api/queries.ts
4. Claude receives duplicate detection response
5. Claude: "I found an existing getUserById() function. Should I use that instead?"
```

---

## Development

### Adding a New Hook

1. Create the hook Python file in `C:\Users\Twisted\.claude\hooks\`
2. Add it to `hooks.json` in the appropriate event section
3. The hook should:
   - Read JSON input from stdin
   - Return JSON response with `success: true/false`
   - Exit with appropriate code (0 for success, 1 for failure)

### Hook Input Format

```json
{
  "tool": "Write",
  "duration_ms": 1234,
  "input": {
    "file_path": "/path/to/file.ts",
    "content": "file content here..."
  }
}
```

### Hook Response Format

```json
{
  "success": true,
  "hook": "hook-name",
  "additional_data": "..."
}
```

---

## Version History

### Version 3.1.0 (January 20, 2026) - NEXUS Validator
- ✅ Added nexus-validator.py for NEXUS Fleet Management standards
- ✅ Integrated nexus-validator into PostToolUse.py orchestrator
- ✅ Added documentation for NEXUS validator rules

### Version 3.0.0 (January 16, 2026) - Hook System Cleanup
- ✅ Removed all unused batch and shell script hooks
- ✅ Created TypeScript type checker hook (ts-checker.py)
- ✅ Created duplicate code detection hook (dedupe-checker.py)
- ✅ Updated PostToolUse.py to orchestrate sub-hooks
- ✅ Simplified to Python-only implementation
- ✅ Updated hooks.json with 15-second timeout for PostToolUse

### Previous Versions
- See project history for legacy batch-based hook system

---

**End of Documentation**
