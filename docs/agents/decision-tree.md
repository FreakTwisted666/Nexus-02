# Decision Tree: Agent Selection Flowchart

Visual decision tree to help developers quickly select the right AI agent (Gemini CLI, Claude Code, Codex) for any task.

**Purpose:** Eliminate decision fatigue by providing a simple, step-by-step flowchart that leads to the optimal agent choice.

---

## 🌳 Master Decision Tree

```mermaid
flowchart TD
    Start([New Task]) --> Q1{Does task involve<br/>UI/UX work?}
    
    Q1 -->|Yes| Q2{Is it primarily<br/>visual/frontend?}
    Q1 -->|No| Q3{Is it infrastructure<br/>or CI/CD?}
    
    Q2 -->|Yes| Gemini[✅ Gemini CLI]
    Q2 -->|No| Q4{Does it need<br/>strict workflow?}
    
    Q3 -->|Yes| Codex[✅ Codex]
    Q3 -->|No| Q5{Is it complex<br/>debugging?}
    
    Q4 -->|Yes| Codex
    Q4 -->|No| Claude[✅ Claude Code]
    
    Q5 -->|Yes| Codex
    Q5 -->|No| Q6{Is it testing<br/>or verification?}
    
    Q6 -->|Yes| Codex
    Q6 -->|No| Claude
    
    style Gemini fill:#e1f5ff
    style Claude fill:#fff4e1
    style Codex fill:#f0f0f0
```

---

## 📊 Detailed Decision Path

### Question 1: Does task involve UI/UX work?

**Ask yourself:**
- Will I be creating or modifying screens, components, or layouts?
- Does the task require visual verification?
- Is styling or design involved?

**If YES** → Go to Question 2  
**If NO** → Go to Question 3

**Examples:**
- ✅ YES: Create new screen, fix layout bug, update component styling
- ❌ NO: Add Convex mutation, configure CI/CD, write tests

---

### Question 2: Is it primarily visual/frontend?

**Ask yourself:**
- Is the majority of work in `apps/nexus/` (single app, role-based UI)?
- Is backend logic minimal or already implemented?
- Do I need to see the UI to verify correctness?

**If YES** → **Use Gemini CLI** ✅
**If NO** → Go to Question 4

**Examples:**
- ✅ YES: New screen creation, component refactoring, UI bug fixes
- ❌ NO: Feature with significant backend logic, full-stack implementation

> **Note:** NEXUS is now a single app (`apps/nexus/`) with role-based UI. The legacy `apps/manager` and `apps/driver` directories are retained for reference only.

---

### Question 3: Is it infrastructure or CI/CD?

**Ask yourself:**
- Does it involve `.github/workflows/`, `.husky/`, or config files?
- Is it a multi-step setup or configuration task?
- Does it require systematic verification?

**If YES** → **Use Codex** ✅  
**If NO** → Go to Question 5

**Examples:**
- ✅ YES: GitHub Actions setup, Git hooks configuration, Docker setup
- ❌ NO: Backend feature, API design, code refactoring

---

### Question 4: Does it need strict workflow?

**Ask yourself:**
- Are there multiple steps that must be followed in order?
- Is systematic verification required?
- Is it a long-running task (3+ hours)?

**If YES** → **Use Codex** ✅  
**If NO** → **Use Claude Code** ✅

**Examples:**
- ✅ YES: Database migration, comprehensive testing, systematic debugging
- ❌ NO: Quick feature implementation, code review, documentation

---

### Question 5: Is it complex debugging?

**Ask yourself:**
- Is it a race condition, memory leak, or performance issue?
- Does it require systematic root cause analysis?
- Will it take multiple hours to debug?

**If YES** → **Use Codex** ✅  
**If NO** → Go to Question 6

**Examples:**
- ✅ YES: Race condition in GPS tracking, memory leak in offline sync
- ❌ NO: Simple bug fix, logic error, quick refactoring

---

### Question 6: Is it testing or verification?

**Ask yourself:**
- Am I writing unit, integration, or E2E tests?
- Is it a verification or validation task?
- Does it require systematic coverage?

**If YES** → **Use Codex** ✅  
**If NO** → **Use Claude Code** ✅

**Examples:**
- ✅ YES: Write test suite, verify type safety, systematic testing
- ❌ NO: Implement feature, design API, write documentation

---

## 🎯 Quick Reference Table

| If your task is... | Use this agent |
|-------------------|----------------|
| Creating a new screen | Gemini CLI |
| Fixing a UI bug | Gemini CLI |
| Implementing a Convex mutation | Claude Code |
| Setting up CI/CD | Codex |
| Writing tests | Codex |
| Debugging a race condition | Codex |
| Designing an API | Claude Code |
| Refactoring UI components | Gemini CLI |
| Configuring Git hooks | Codex |
| Quick feature implementation | Claude Code |

---

## 🔄 Special Cases

### Case 1: Full-Stack Feature

**Scenario:** Implement a feature that involves both UI and backend.

**Decision:**
1. **Primary Agent:** Depends on which is more complex
   - If UI-heavy → Gemini CLI (primary), Claude Code (secondary)
   - If backend-heavy → Claude Code (primary), Gemini CLI (secondary)
2. **Coordination:** Primary/secondary model with handoff

**Example:**
- **Task:** Implement real-time driver tracking
- **Primary:** Gemini CLI (complex UI with map, pins, animations)
- **Secondary:** Claude Code (simple Convex query for driver locations)

---

### Case 2: Exploratory Work

**Scenario:** Requirements are unclear, need to explore options.

**Decision:** **Use Claude Code** ✅

**Rationale:**
- Claude excels at exploratory work
- Can adapt to changing requirements
- Good at prototyping and iteration

**Example:**
- **Task:** Explore different approaches for offline sync
- **Agent:** Claude Code (flexible, can try multiple approaches)

---

### Case 3: Systematic Refactoring

**Scenario:** Large-scale refactoring across many files.

**Decision:**
1. **If UI-heavy** → Gemini CLI (large context window)
2. **If backend-heavy** → Claude Code (general intelligence)
3. **If requires strict steps** → Codex (systematic execution)

**Example:**
- **Task:** Refactor all screens to use new navigation pattern
- **Agent:** Gemini CLI (can process entire app in context)

---

### Case 4: Urgent Bug Fix

**Scenario:** Production bug needs immediate fix.

**Decision:** **Use Claude Code** ✅

**Rationale:**
- Claude is fastest for quick fixes
- Good at reasoning through issues
- Flexible and adaptive

**Example:**
- **Task:** Fix critical bug in shipment creation
- **Agent:** Claude Code (fast, flexible, good reasoning)

---

## 🎨 Visual Decision Aid

### Agent Selection by Component

```mermaid
graph TD
    Root[NEXUS Codebase] --> Apps[apps/]
    Root --> Convex[convex/]
    Root --> AI[ai/]
    Root --> Config[Config Files]
    
    Apps --> Manager[manager/]
    Apps --> Driver[driver/]
    
    Manager --> GeminiM[Gemini CLI]
    Driver --> GeminiD[Gemini CLI]
    
    Convex --> ClaudeC[Claude Code]
    AI --> ClaudeA[Claude Code]
    
    Config --> GitHub[.github/]
    Config --> Husky[.husky/]
    Config --> Other[Other configs]
    
    GitHub --> CodexG[Codex]
    Husky --> CodexH[Codex]
    Other --> ClaudeO[Claude Code]
    
    style GeminiM fill:#e1f5ff
    style GeminiD fill:#e1f5ff
    style ClaudeC fill:#fff4e1
    style ClaudeA fill:#fff4e1
    style ClaudeO fill:#fff4e1
    style CodexG fill:#f0f0f0
    style CodexH fill:#f0f0f0
```

### Agent Selection by Task Duration

```mermaid
graph LR
    Quick[< 1 hour] --> Claude1[Claude Code]
    Medium[1-3 hours] --> Decision{UI involved?}
    Long[3+ hours] --> Decision2{UI-heavy?}
    
    Decision -->|Yes| Gemini2[Gemini CLI]
    Decision -->|No| Claude2[Claude Code]
    
    Decision2 -->|Yes| Gemini3[Gemini CLI]
    Decision2 -->|No| Codex3[Codex]
    
    style Claude1 fill:#fff4e1
    style Claude2 fill:#fff4e1
    style Gemini2 fill:#e1f5ff
    style Gemini3 fill:#e1f5ff
    style Codex3 fill:#f0f0f0
```

---

## 🚀 Quick Start Guide

### Step 1: Identify Your Task

Write down:
- What needs to be done?
- Which files/components are involved?
- What's the expected outcome?

### Step 2: Answer Key Questions

1. Is it UI/UX work?
2. Is it infrastructure/CI/CD?
3. Does it need strict workflow?
4. Is it complex debugging?
5. Is it testing/verification?

### Step 3: Follow the Decision Tree

Use the flowchart above to navigate to the recommended agent.

### Step 4: Verify Your Choice

Check the **Quick Reference Table** to confirm your decision makes sense.

### Step 5: Execute

Activate the chosen agent and provide clear requirements.

---

## 💡 Pro Tips

1. **When in doubt, use Claude Code** - It's the most flexible and handles most tasks well
2. **UI work almost always goes to Gemini** - Visual verification is critical
3. **Infrastructure work almost always goes to Codex** - Strict workflows prevent errors
4. **Complex debugging goes to Codex** - Systematic approach finds root causes
5. **Quick fixes go to Claude** - Fast and flexible for urgent work

---

## 🎯 Success Metrics

Track these metrics to validate agent selection:
- **Task completion time** - Is the agent finishing tasks efficiently?
- **Quality of output** - Are there fewer bugs/issues?
- **Developer satisfaction** - Is the agent easy to work with?
- **Rework rate** - How often do tasks need to be redone?

If metrics are poor, revisit the decision tree and adjust criteria.

---

## 📚 References

- **Related Documentation:**
  - [Agent Profiles](./agent-profiles.md)
  - [Responsibility Matrix](./responsibility-matrix.md)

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

---

## 🔄 Maintenance

Update this decision tree when:
- New agent capabilities are discovered
- Decision criteria change
- Team learns new patterns
- Edge cases are identified

**Last Updated:** January 2026  
**Owner:** Development Team
