---
description: Delegate tasks to Claude Code, Gemini CLI, or Codex MCP sub-agents for autonomous execution
---

# Sub-Agent Delegation Workflow

Orchestrate work by delegating to Claude Code, Gemini CLI (shell), or Codex MCP.

---

## 🎯 Agent Selection Guide

**Source of truth:** [Decision Tree](../../docs/agents/decision-tree.md) + [Agent Profiles](../../docs/agents/agent-profiles.md). This workflow focuses on practical delegation and prompts.

### Decision Tree (Summary)
1. **UI/UX work?**
   - **Primarily visual/frontend** → **Gemini CLI**
   - Otherwise → **Strict workflow needed?** → (Yes: **Codex**, No: **Claude Code**)
2. **Not UI/UX** → **Infrastructure/CI/CD?** → (Yes: **Codex**)
3. **Not infra** → **Complex debugging?** or **Testing/verification?** → (Yes: **Codex**, No: **Claude Code**)

**When in doubt:** use **Claude Code**.

### Quick Decision Table

| If the task is... | Delegate to... |
|---|---|
| UI/UX and primarily visual/frontend | **Gemini CLI** |
| UI/UX but needs strict workflow/verification | **Codex MCP** |
| Infrastructure/CI/CD | **Codex MCP** |
| Testing/verification or complex debugging | **Codex MCP** |
| Anything else / unclear / exploratory | **Claude Code** |

---

## Quick Reference

| Agent | Best For | Invocation |
|-------|----------|------------|
| **Claude Code** | Default for most tasks: backend features, architecture, exploratory work | `claude -p "..."` or `claude -p /orchestrator "..."` |
| **Gemini CLI** | UI/UX + visual verification, large cross-file refactors in `apps/*` | `gemini -p "..."` |
| **Codex MCP** | CI/CD + infra, systematic testing/verification, complex debugging, strict workflows | `mcp_codex_codex(...)` |

---

## Claude Code Orchestrator

The Master Orchestrator with ULTRATHINK reasoning, Brain MCP context, and Ralph Loop execution.

### What `/orchestrator` Does

- Enables **multi-agent orchestration** (Claude can spawn sub-agents to parallelize work).
- Uses **Brain MCP** for context + task syncing (when configured).
- Runs a structured **plan → execute → verify** loop (Ralph Loop).

### Basic Invocation (Non-Orchestrator)
```powershell
claude -p "Your task prompt here"
```

### Basic Invocation
// turbo
```powershell
claude -p /orchestrator "Your complex task description"
```

### Orchestration Phases
1. **Resource Discovery** - Scans agents, commands, MCP tools, project context
2. **Requirement Analysis** - Parses input, clarifies ambiguity, defines Done
3. **Orchestration Plan** - Creates `orchestration_plan.md` + syncs to Brain MCP tasks
4. **Ralph Loop Execution** - Autonomous execution with recovery handling
5. **Verification** - Validates output meets original intent

### Example: Feature Implementation
```powershell
claude -p /orchestrator "Implement the complete fleet tracking feature with schema, queries, mutations, tests, and documentation"
```

### Example: Debug Session
```powershell
claude -p /orchestrator "Debug and fix all TypeScript errors in the convex/ directory"
```

### Example: Multi-Agent Workflow
```powershell
claude -p /orchestrator "Create a new screen for shipment details with real-time updates, proper hooks, and full test coverage"
```

### Key Features
- **Brain MCP Integration** - Auto-syncs tasks to `.agentos/tasks.json`
- **Ralph Loop** - Autonomous execution with blocker recovery
- **Context Engineering** - Optimized for 150k token limit
- **Verification** - Built-in validation against success criteria

---

## Gemini CLI (Shell)

### Basic Invocation
// turbo
```powershell
gemini -p "Your task prompt here"
```

### Autonomous Mode
// turbo
```powershell
gemini -y -p "Task with auto-approval"
```

### With Context File
// turbo
```powershell
gemini -p "Read apps/manager and implement [SCREEN] following existing navigation + styling patterns"
```

### Scoped Task (UI/UX Example)
```powershell
gemini -p "
[ACTION] Create a new Shipment Details screen
[ROLE] Expert React Native + NativeWind developer
[CONTEXT] Reference apps/manager navigation + existing ShipmentCard components
[SUCCESS] New screen renders correctly on iOS + Android and matches design patterns
[CONSTRAINTS] Do NOT touch convex/ unless explicitly requested
"
```

---

## Codex MCP

### Basic Invocation
```
mcp_codex_codex(
  prompt: "Your task description",
  cwd: "C:/Users/Twisted/Desktop/Nexus-02",
  sandbox: "workspace-write",
  model: "gpt-5.2-codex"
)
```

### Safe Read-Only Analysis
```
mcp_codex_codex(
  prompt: "Analyze the architecture of convex/ and summarize the data model",
  cwd: "C:/Users/Twisted/Desktop/Nexus-02",
  sandbox: "read-only"
)
```

### Full Access Implementation
```
mcp_codex_codex(
  prompt: "Implement the missing CRUD operations for Routes table in convex/routes.ts",
  cwd: "C:/Users/Twisted/Desktop/Nexus-02",
  sandbox: "workspace-write",
  approval-policy: "on-failure"
)
```

### With Developer Instructions
```
mcp_codex_codex(
  prompt: "Create unit tests for convex/shipments.ts",
  cwd: "C:/Users/Twisted/Desktop/Nexus-02",
  developer-instructions: "Use Vitest. Follow patterns in tests/convex/*.test.ts. Target >80% coverage.",
  sandbox: "workspace-write"
)
```

### Continue Conversation
```
mcp_codex_codex-reply(
  conversationId: "<ID_FROM_PREVIOUS>",
  prompt: "Now add integration tests for the same module"
)
```

---

## Agent Patterns

### Pick a Primary Agent First

1. Choose the **primary** agent using [docs/agents/decision-tree.md](../../docs/agents/decision-tree.md).
2. Add a **secondary** agent only when needed (full-stack split, strict verification, or deep UI).

### Planning → Implementation → Verification (Typical)

**Step 1: Plan (Claude Code)**
```powershell
claude -p /orchestrator "Draft an implementation plan for [FEATURE]. Output to .agentos/plans/feature.md (steps, files, risks, verification)."
```

**Step 2: Implement (Primary Agent)**
- **UI-heavy** → Gemini CLI
- **Backend/architecture/exploratory** → Claude Code
- **Strict workflow / CI/CD / tests** → Codex MCP

**Step 3: Verify (Match the verification type)**
- **Automated tests / typechecks / systematic verification** → Codex MCP
- **Visual UI verification** → Gemini CLI

---

### Parallel Agent Execution

```powershell
# Delegate independent tasks to multiple agents
Start-Job { gemini -p "Implement Manager UI: ShipmentDetailsScreen and supporting components" }
Start-Job { claude -p /orchestrator "Implement required Convex query/mutation for shipment details (no UI changes)" }

# Wait for all to complete
Get-Job | Wait-Job | Receive-Job
```

Then run systematic verification (tests/typechecks) via Codex MCP.

---

### ARCS Prompt Template

Use this structure for clear delegation:

```
[ACTION] What specific task to perform
[ROLE] What persona/expertise to adopt
[CONTEXT] What files/information are relevant
[SUCCESS] What does a successful output look like
[CONSTRAINTS] What NOT to do
```

---

## Codex Sandbox Modes

| Mode | Use Case |
|------|----------|
| `read-only` | Analysis, review, documentation |
| `workspace-write` | Implementation, file creation |
| `danger-full-access` | System changes (use rarely) |

## Codex Approval Policies

| Policy | Behavior |
|--------|----------|
| `untrusted` | Approve every command |
| `on-failure` | Approve only if command fails |
| `on-request` | Approve when agent requests |
| `never` | Never ask, auto-approve all |

---

## When to Use Which

> 📚 **Detailed guidance:** [docs/agents/responsibility-matrix.md](../../docs/agents/responsibility-matrix.md)

**Use Claude Code Orchestrator when:**
- Complex multi-phase workflows
- Brain MCP task tracking needed
- Ralph Loop autonomous execution
- Planning + Implementation + Verification cycles
- Cross-component coordination

**Use Gemini CLI when:**
- UI/UX tasks with visual verification
- Quick one-off frontend tasks
- Parallel job orchestration
- Large context needed (1M tokens)

**Use Codex MCP when:**
- Long-running autonomous work
- CI/CD and infrastructure setup
- Complex multi-step testing
- Systematic debugging (race conditions, memory leaks)
- Sandboxed execution required

---

## Safety Guidelines

1. Always scope tasks clearly
2. Use `read-only` sandbox for analysis
3. Include explicit constraints
4. Request verification steps
5. Limit concurrent agents to 3 (API limits)
