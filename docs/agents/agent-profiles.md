# Agent Profiles: Gemini CLI, Claude Code, Codex

Detailed profiles of the three AI coding agents used in the NEXUS project, documenting their strengths, weaknesses, ideal use cases, and anti-patterns.

**Purpose:** Help developers quickly select the right agent for any task to optimize for quality, speed, and developer experience.

---

## 🤖 Gemini CLI

### Core Strengths

**1. Context King (1M Token Window)**
- Can process entire codebases in a single context
- Excellent for tasks requiring deep understanding of multiple interconnected files
- Ideal for refactoring that spans many modules
- Can hold entire conversation history without losing context

**2. Frontend Specialist**
- Excels at UI/UX tasks requiring visual verification
- Strong understanding of React Native, Expo, NativeWind patterns
- Can reason about component hierarchies and styling
- Good at identifying visual bugs and layout issues

**3. Design Focus**
- Component design and screen layouts
- Tailwind CSS / NativeWind styling
- Responsive design patterns
- Visual hierarchy and spacing

### Ideal Use Cases

| Task Type | Example | Why Gemini? |
|-----------|---------|-------------|
| **New Screen Creation** | Create `LiveMapScreen.tsx` with real-time driver tracking | Needs to understand entire app structure, navigation, and styling patterns |
| **Component Refactoring** | Split `ShipmentCard.tsx` into smaller components | Can see all usages across the codebase and maintain consistency |
| **UI Bug Fixes** | Fix layout issues in `PODCaptureScreen` | Can visualize the component tree and identify styling conflicts |
| **Design System Work** | Update color palette across all screens | Can process all files and ensure consistent application |
| **Cross-Module Features** | Add notification system across NEXUS app (shared components) | Can understand entire app structure simultaneously |

### Weaknesses & Anti-Patterns

❌ **Not Ideal For:**
- Backend-only tasks (Convex functions, database schema)
- Infrastructure configuration (CI/CD, Git hooks)
- Debugging complex logic without visual component
- Tasks requiring strict workflow adherence

❌ **Anti-Patterns:**
- Using Gemini for simple config file updates
- Using Gemini for backend-only Convex mutations
- Using Gemini when no UI verification is needed

### Configuration & Setup

**Location:** [.gemini/settings.json](../../.gemini/settings.json)

**Key Settings:**
```json
{
  "model": "gemini-3.0-pro",
  "contextWindow": 1000000,
  "temperature": 0.7
}
```

**Activation:**
```bash
# From project root
gemini chat

# Or via workflow
/gemini <task description>
```

### Best Practices

✅ **Do:**
- Provide full context about the UI/UX requirements
- Ask for visual verification steps
- Request component hierarchy diagrams
- Leverage the large context window for cross-file refactoring

✅ **Don't:**
- Use for tasks with no visual component
- Expect strict workflow adherence
- Use for simple one-file changes

---

## 🧠 Claude Code

### Core Strengths

**1. General Intelligence**
- Recommended agent for most tasks
- Strong reasoning and problem-solving capabilities
- Excellent at understanding complex requirements
- Good balance of speed and quality

**2. Multi-Agent Orchestrator**
- Can spawn multiple sub-agents simultaneously
- Coordinates parallel work streams
- Delegates tasks to specialized agents
- Manages handoffs between agents

**3. Flexible & Adaptive**
- Handles diverse task types well
- Adapts to changing requirements
- Good at exploratory work
- Strong at architectural decisions

### Ideal Use Cases

| Task Type | Example | Why Claude? |
|-----------|---------|-------------|
| **Feature Implementation** | Implement auto-dispatch flow with Genkit | Requires understanding of AI, backend, and frontend integration |
| **Code Review & Refactoring** | Refactor `auth.ts` for better type safety | Strong reasoning about code quality and patterns |
| **Debugging** | Fix race condition in GPS tracking | Can reason through complex logic and edge cases |
| **Architecture Design** | Design multi-tenancy strategy for Convex | Excellent at high-level system design |
| **General Development** | Add new Convex mutation for shipment updates | Default choice for standard development tasks |

### Weaknesses & Anti-Patterns

❌ **Not Ideal For:**
- Tasks requiring strict workflow adherence (use Codex)
- Long-running systematic testing (use Codex)
- UI-heavy tasks with visual verification (use Gemini)

❌ **Anti-Patterns:**
- Using Claude for tasks that need strict step-by-step execution
- Using Claude when visual verification is critical
- Using Claude for tasks better suited to specialized agents

### Configuration & Setup

**Location:** [.claude/settings.json](../../.claude/settings.json)

**Key Settings:**
```json
{
  "model": "claude-opus-4-5",
  "maxTokens": 8192,
  "temperature": 0.7
}
```

**Activation:**
```bash
# Via Traycer AI - Claude is the default agent

# Or via direct invocation
claude <task description>
```

### Best Practices

✅ **Do:**
- Use as default agent for general tasks
- Leverage multi-agent capabilities for parallel work
- Ask for architectural guidance
- Use for exploratory work and prototyping

✅ **Don't:**
- Use when strict workflow adherence is required
- Use for UI-heavy tasks without backend logic
- Expect systematic testing execution

---

## 🔧 Codex

### Core Strengths

**1. Complex Task Master**
- Excels at long-running, multi-step tasks
- Handles complex workflows with many dependencies
- Systematic and thorough execution
- Good at breaking down large tasks into subtasks

**2. Strict Workflow Execution**
- Follows workflows precisely
- Adheres to defined processes
- Ensures all steps are completed
- Good at checklists and verification

**3. Debugging & Planning**
- Systematic problem-solving approach
- Complex decision-making with clear reasoning
- Root cause analysis
- Structured testing and verification

### Ideal Use Cases

| Task Type | Example | Why Codex? |
|-----------|---------|-------------|
| **CI/CD Configuration** | Set up GitHub Actions with quality gates | Requires strict workflow, testing, and verification |
| **Git Hooks Setup** | Configure Husky pre-commit and pre-push hooks | Multi-step process with testing requirements |
| **Systematic Testing** | Write comprehensive test suite for auth module | Needs structured approach and thorough coverage |
| **Complex Debugging** | Debug race condition in offline POD sync | Requires systematic analysis and verification |
| **Infrastructure Work** | Set up monorepo TypeScript project references | Complex configuration with many moving parts |

### Weaknesses & Anti-Patterns

❌ **Not Ideal For:**
- Simple, one-off tasks (use Claude)
- UI/UX work requiring visual verification (use Gemini)
- Exploratory work without clear requirements
- Tasks requiring flexibility and adaptation

❌ **Anti-Patterns:**
- Using Codex for simple config file updates
- Using Codex when requirements are unclear
- Using Codex for UI-heavy tasks

### Configuration & Setup

**Location:** [.agent/workflows/](../../.agent/workflows/)

**Key Settings:**
- Default Model: `gpt-5.2-codex`
- Operates through structured workflows
- Workflows defined in `.agent/workflows/` directory
- Uses strict execution mode with checkpoints

**Activation:**
```bash
# Via workflow
/debug <problem description>  # Rubber Duck debugging
/sub-agent <task description>  # Autonomous execution

# Or via Codex MCP
mcp_codex_codex(prompt: "...", sandbox: "workspace-write")
```

### Best Practices

✅ **Do:**
- Provide clear, structured requirements
- Define acceptance criteria upfront
- Use for tasks with multiple verification steps
- Leverage for systematic testing and debugging

✅ **Don't:**
- Use for exploratory work
- Use when requirements are unclear
- Expect flexibility in execution
- Use for simple, one-file changes

---

## 🎯 Quick Selection Guide

### By Task Complexity

| Complexity | Agent | Rationale |
|------------|-------|-----------|
| **Simple** (1 file, < 1 hour) | Claude Code | Fast, flexible, good default |
| **Medium** (2-5 files, 1-3 hours) | Claude Code or Gemini (if UI) | Depends on UI involvement |
| **Complex** (5+ files, 3+ hours) | Codex or Gemini (if UI-heavy) | Needs structure or deep context |

### By Task Type

| Task Type | Primary Agent | Secondary Agent | Notes |
|-----------|---------------|-----------------|-------|
| **New Screen** | Gemini CLI | Claude Code | Gemini for UI, Claude for logic |
| **Backend Feature** | Claude Code | Codex (if complex) | Claude for flexibility |
| **CI/CD Setup** | Codex | Claude Code | Codex for strict workflows |
| **Bug Fix** | Claude Code | Codex (if systematic) | Claude for quick fixes |
| **Refactoring** | Gemini CLI (if UI) | Claude Code | Gemini for cross-file UI |
| **Testing** | Codex | Claude Code | Codex for systematic coverage |
| **Documentation** | Claude Code | - | Claude for writing |
| **Architecture** | Claude Code | - | Claude for design decisions |

### By Component

| Component | Primary Agent | Rationale |
|-----------|---------------|-----------|
| **apps/nexus/** | Gemini CLI | Single app with role-based UI, needs visual verification |
| **apps/manager/** | Gemini CLI | Legacy reference (retained) |
| **apps/driver/** | Gemini CLI | Legacy reference (retained) |
| **convex/** | Claude Code | Backend logic, no UI |
| **ai/** | Claude Code | AI flows, no UI |
| **.github/workflows/** | Codex | CI/CD requires strict workflows |
| **.husky/** | Codex | Git hooks require strict workflows |
| **docs/** | Claude Code | Documentation writing |

---

## 🔄 Coordination Patterns

### Primary/Secondary Model

**Pattern:** One agent owns the task, others provide input.

**Example: New Feature with UI + Backend**
1. **Primary:** Gemini CLI (owns UI implementation)
2. **Secondary:** Claude Code (provides backend mutations)
3. **Handoff:** Gemini calls Claude for backend, then integrates

```mermaid
sequenceDiagram
    participant User
    participant Gemini as Gemini CLI (Primary)
    participant Claude as Claude Code (Secondary)
    
    User->>Gemini: Implement LiveMapScreen with real-time tracking
    Gemini->>Gemini: Design UI components and layout
    Gemini->>Claude: Need Convex query for driver locations
    Claude->>Claude: Implement getActiveDrivers query
    Claude->>Gemini: Return query implementation
    Gemini->>Gemini: Integrate query into UI
    Gemini->>User: Complete feature with UI + backend
```

### Sequential Handoff

**Pattern:** Agent A completes, then Agent B takes over.

**Example: Infrastructure Setup → Feature Implementation**
1. **Phase 1:** Codex sets up CI/CD pipeline
2. **Phase 2:** Claude implements feature using new pipeline
3. **Phase 3:** Gemini adds UI for feature

```mermaid
graph LR
    A[Codex: CI/CD Setup] --> B[Claude: Backend Feature]
    B --> C[Gemini: UI Implementation]
    C --> D[Codex: E2E Testing]
```

### Parallel with Merge

**Pattern:** Agents work simultaneously, developer merges changes.

**Example: Parallel Feature Development**
1. **Agent 1:** Gemini implements Manager app UI
2. **Agent 2:** Claude implements Convex backend
3. **Agent 3:** Codex sets up testing infrastructure
4. **Developer:** Merges all changes

```mermaid
graph TD
    Start[Feature Kickoff] --> A[Gemini: Manager UI]
    Start --> B[Claude: Convex Backend]
    Start --> C[Codex: Testing Setup]
    A --> Merge[Developer Merges]
    B --> Merge
    C --> Merge
    Merge --> Done[Feature Complete]
```

---

## 📚 References

- **Agent Configurations:**
  - [.gemini/settings.json](../../.gemini/settings.json)
  - [.claude/settings.json](../../.claude/settings.json)
  - [.agent/workflows/](../../.agent/workflows/)

- **Workflows:**
  - [ai-feature.md](../../.agent/workflows/ai-feature.md)
  - [convex-feature.md](../../.agent/workflows/convex-feature.md)
  - [mobile-screen.md](../../.agent/workflows/mobile-screen.md)
  - [debug.md](../../.agent/workflows/debug.md)
  - [sub-agent.md](../../.agent/workflows/sub-agent.md)

- **Related Documentation:**
  - [Responsibility Matrix](./responsibility-matrix.md)
  - [Decision Tree](./decision-tree.md)

---

## 🔄 Maintenance

This document should be updated when:
- New agent capabilities are discovered
- Agent strengths/weaknesses change
- New workflows are added
- Team learns new coordination patterns

**Last Updated:** January 2026  
**Owner:** Development Team
