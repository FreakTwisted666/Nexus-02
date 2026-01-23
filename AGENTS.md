# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Gemini CLI, Codex, etc.) when working with code in this repository.

---

## 🎯 Quick Agent Selection

> **Need help choosing an agent?** Answer these three questions:

| Question | If YES | If NO |
|----------|--------|-------|
| **1. Is it UI/UX work?** | → Gemini CLI | → Continue |
| **2. Is it infrastructure/CI/CD?** | → Codex | → Continue |
| **3. Is it complex debugging or testing?** | → Codex | → Claude Code |

📚 **For detailed guidance:** See [docs/agents/decision-tree.md](docs/agents/decision-tree.md)

---

## 🤖 Agent Overview

| Agent | Best For | Key Strength | Model |
|-------|----------|--------------|-------|
| **🤖 Gemini CLI** | UI/UX, Frontend, Multi-file refactoring | 1M token context window | gemini-3.0-pro |
| **🧠 Claude Code** | General development, Architecture, Backend | Multi-agent orchestration | claude-opus-4-5 |
| **🔧 Codex** | CI/CD, Testing, Complex debugging | Strict workflow execution | gpt-5.2-codex |

---

## 📋 Task Type Quick Reference

| Task Type | Primary Agent | Why? |
|-----------|---------------|------|
| New screen creation | Gemini CLI | UI/UX expertise, visual verification |
| Component refactoring | Gemini CLI | Large context for cross-file changes |
| Convex query/mutation | Claude Code | Backend logic, data modeling |
| Genkit flow creation | Claude Code | AI orchestration, prompt engineering |
| CI/CD pipeline setup | Codex | Strict workflow, multi-step config |
| Git hooks configuration | Codex | Systematic setup with verification |
| Unit/integration tests | Codex | Thorough coverage, systematic approach |
| Quick bug fix | Claude Code | Fast, flexible, good reasoning |
| Complex debugging | Codex | Root cause analysis, systematic |
| Documentation | Claude Code | Technical writing |

---

## 🌳 Visual Decision Tree

```mermaid
flowchart TD
    Start([New Task]) --> Q1{UI/UX work?}
    
    Q1 -->|Yes| Q2{Primarily visual?}
    Q1 -->|No| Q3{Infrastructure/CI/CD?}
    
    Q2 -->|Yes| Gemini[✅ Gemini CLI]
    Q2 -->|No| Q4{Strict workflow?}
    
    Q3 -->|Yes| Codex[✅ Codex]
    Q3 -->|No| Q5{Complex debugging?}
    
    Q4 -->|Yes| Codex
    Q4 -->|No| Claude[✅ Claude Code]
    
    Q5 -->|Yes| Codex
    Q5 -->|No| Q6{Testing/verification?}
    
    Q6 -->|Yes| Codex
    Q6 -->|No| Claude
    
    style Gemini fill:#e1f5ff
    style Claude fill:#fff4e1
    style Codex fill:#f0f0f0
```

---

## 📁 Agent Selection by Component

| Directory | Agent | Rationale |
|-----------|-------|-----------|
| `apps/nexus/` | Gemini CLI | UI-heavy, visual verification (single app, role-based UI) |
| `apps/manager/` | Gemini CLI | Legacy reference (retained, code merged into apps/nexus) |
| `apps/driver/` | Gemini CLI | Legacy reference (retained, code merged into apps/nexus) |
| `convex/` | Claude Code | Backend logic, no UI |
| `ai/` | Claude Code | AI flows, orchestration |
| `.github/workflows/` | Codex | CI/CD, strict workflows |
| `.husky/` | Codex | Git hooks, verification |
| `docs/` | Claude Code | Documentation writing |

---

## 📚 Detailed Documentation

For comprehensive agent guidance, see:

| Document | Contents |
|----------|----------|
| [**Agent Profiles**](docs/agents/agent-profiles.md) | Strengths, weaknesses, use cases, anti-patterns |
| [**Responsibility Matrix**](docs/agents/responsibility-matrix.md) | Task ↔ agent mapping |
| [**Decision Tree**](docs/agents/decision-tree.md) | Visual flowcharts, special cases |
| [**Sub-Agent Workflow**](.agent/workflows/sub-agent.md) | Delegation patterns and invocation commands |

---

## 🧭 Context-Gen / AgentOS (Onboarding)

This repo uses AgentOS (`.agentos/`) for persistent memory, task tracking, and reports. Prefer Context-Gen MCP tools to quickly ground yourself in the codebase before making changes.

**Recommended flow**
1. Generate focused context for the area you’re changing (avoid repo-wide dumps).
2. Recall any saved memory keys relevant to the task.
3. After completing work, remember any new “stable facts” (commands, pitfalls, architecture notes).

**Suggested memory keys**
- `onboarding_repo_root` (stack + repo identity)
- `onboarding_quickstart_commands` (PowerShell-friendly setup/run)
- `onboarding_agent_routing` (who does what)
- `onboarding_shell_note` (Windows PowerShell command chaining uses `;`, not `&&`)

---

## Project Documentation (Not Duplicated Here)

To avoid scope creep and stale duplication, project/architecture details live in:

- [README.md](README.md) (overview, quick start)
- [SPEC.md](SPEC.md) (complete architecture, data model, security, deployment)
- [docs/standards.md](docs/standards.md) (engineering + agent-selection standards)

---

## ExecPlans

When writing complex features or significant refactors, use an ExecPlan (as described in `PLANS.md`) from design to implementation.
