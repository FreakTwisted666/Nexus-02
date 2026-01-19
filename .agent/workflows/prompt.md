---
description: Project Orchestrator + Prompt Architect - Recommend best next steps from Brain MCP tasks/memory and generate a next-agent handoff prompt
---

# Orchestrator Prompt Generation Workflow

Generate strategic next-step recommendations and handoff prompts for the NEXUS
project using Brain MCP as the single source of truth.

## Steps

// turbo

### 1. Query Brain MCP Status

Get current project state from AgentOS:

```
mcp_brain-mcp_agentos_status(directory: "C:/Users/Twisted/Desktop/Nexus-02")
```

Returns: `{ tasks: { total, pending, completed }, memory: { facts } }`

// turbo

### 2. List Pending Tasks

Retrieve all pending work items:

```
mcp_brain-mcp_agentos_task(
  action: "list",
  directory: "C:/Users/Twisted/Desktop/Nexus-02",
  status: "pending"
)
```

// turbo

### 3. Recall Key Memory Facts

Retrieve stored project context:

```
mcp_brain-mcp_agentos_memory(
  action: "recall",
  directory: "C:/Users/Twisted/Desktop/Nexus-02",
  key: "last_recommendation"
)

mcp_brain-mcp_agentos_memory(
  action: "recall", 
  directory: "C:/Users/Twisted/Desktop/Nexus-02",
  key: "current_phase"
)
```

### 4. Identify Priority Work

Prioritize based on task properties:

| Priority     | Filter                 | Action                  |
| ------------ | ---------------------- | ----------------------- |
| **Critical** | `priority: "critical"` | Work on first, blockers |
| **High**     | `priority: "high"`     | Core functionality      |
| **Normal**   | `priority: "normal"`   | Standard features       |
| **Low**      | `priority: "low"`      | Nice-to-haves           |

Also check `GEMINI.md` for strategic context and module map.

### 5. Generate Handoff Prompt

Create a detailed prompt for the next agent session:

```markdown
## Context

[Brief project state from Brain MCP status]

- Tasks: X pending, Y completed
- Key memories: [relevant stored facts]

## Objective

[Specific task from pending list to accomplish]

## Files to Modify

- `path/to/file1.ts` - [what to change]
- `path/to/file2.ts` - [what to change]

## Acceptance Criteria

- [ ] Criterion 1
- [ ] Criterion 2

## Reference

- [GEMINI.md for module map]
- [Relevant SPEC.md files]
```

### 6. Update Brain MCP Memory

Store the recommendation for session continuity:

```
mcp_brain-mcp_agentos_memory(
  action: "remember",
  directory: "C:/Users/Twisted/Desktop/Nexus-02",
  key: "last_recommendation",
  value: "<timestamp>: <task_id> - <summary>",
  source: "claude"
)

mcp_brain-mcp_agentos_memory(
  action: "remember",
  directory: "C:/Users/Twisted/Desktop/Nexus-02",
  key: "current_phase",
  value: "EXECUTION | PLANNING | VERIFICATION",
  source: "claude"
)
```

---

## Output Format

The generated prompt should be:

- **Self-contained** - All context from Brain MCP
- **Actionable** - Clear deliverables tied to task IDs
- **Scoped** - Single session achievable
- **Verifiable** - Testable acceptance criteria

## Example Usage

```
# 1. Check status
mcp_brain-mcp_agentos_status(directory: "...")

# 2. Get pending tasks
mcp_brain-mcp_agentos_task(action: "list", status: "pending")

# 3. Select highest priority task (critical > high > normal)
# 4. Generate prompt with context
# 5. Store recommendation in memory
```
