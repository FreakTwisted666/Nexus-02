---
description: Use Brain MCP for project context, task management, code analysis, and documentation generation
---

# Brain MCP Workflow

Leverage Brain MCP's AgentOS capabilities for intelligent project management and
analysis.

---

## Available Capabilities

| Category          | Tools                                                                         | Purpose                  |
| ----------------- | ----------------------------------------------------------------------------- | ------------------------ |
| **AgentOS**       | `agentos_init`, `agentos_status`, `agentos_task`, `agentos_memory`            | Task & memory management |
| **Analysis**      | `analyze_architecture`, `inspect_code_quality`, `search_code`                 | Code intelligence        |
| **Documentation** | `generate_readme`, `generate_docs`, `generate_context`, `generate_changelog`  | Auto-documentation       |
| **Workflows**     | `workflow_create`, `workflow_list`, `workflow_execute`, `workflow_definition` | Automation               |
| **Git**           | `smart_diff`, `get_changed_files`, `watch_changes`                            | Version control          |

---

## AgentOS Operations

// turbo

### Initialize AgentOS

First-time setup for a new project:

```
mcp_brain-mcp_agentos_init(directory: "C:/Users/Twisted/Desktop/Nexus-02")
```

Creates `.agentos/` with task and memory storage.

// turbo

### Check Project Status

Get current task and memory counts:

```
mcp_brain-mcp_agentos_status(directory: "C:/Users/Twisted/Desktop/Nexus-02")
```

Returns: `{ tasks: { total, pending, completed }, memory: { facts } }`

### Task Management

Add, list, and complete tasks:

```
# Add a new task
mcp_brain-mcp_agentos_task(
  action: "add",
  directory: "...",
  description: "Implement autoDispatchFlow",
  priority: "high",
  source: "claude"
)

# List pending tasks
mcp_brain-mcp_agentos_task(
  action: "list",
  directory: "...",
  status: "pending"
)

# Complete a task
mcp_brain-mcp_agentos_task(
  action: "complete",
  directory: "...",
  taskId: "mkgv83nyzwa"
)
```

### Memory Operations

Store and recall project facts:

```
# Remember a fact
mcp_brain-mcp_agentos_memory(
  action: "remember",
  directory: "...",
  key: "api_version",
  value: "v2.1.0",
  source: "claude"
)

# Recall a fact
mcp_brain-mcp_agentos_memory(
  action: "recall",
  directory: "...",
  key: "api_version"
)
```

---

## Code Analysis

// turbo

### Analyze Architecture

Generate project structure visualization:

```
mcp_brain-mcp_analyze_architecture(
  directory: "C:/Users/Twisted/Desktop/Nexus-02",
  format: "mermaid"  # or "json", "text"
)
```

Returns Mermaid diagram of project structure.

// turbo

### Inspect Code Quality

Find complex/problematic code:

```
mcp_brain-mcp_inspect_code_quality(
  directory: "C:/Users/Twisted/Desktop/Nexus-02",
  minComplexity: 5
)
```

Returns functions exceeding complexity threshold.

// turbo

### Search Code

Fuzzy search across codebase:

```
mcp_brain-mcp_search_code(
  directory: "C:/Users/Twisted/Desktop/Nexus-02",
  query: "autoDispatch"
)
```

---

## Documentation Generation

// turbo

### Generate README

Auto-generate project README:

```
mcp_brain-mcp_generate_readme(
  directory: "C:/Users/Twisted/Desktop/Nexus-02"
)
```

### Generate Context

Create LLM-optimized context from files:

```
mcp_brain-mcp_generate_context(
  paths: ["src/**/*.ts", "convex/**/*.ts"],
  template: "detailed",  # or "compact", "structured", "dependencies", "api"
  options: {
    includeTree: true,
    includeFunctions: true,
    includeTypes: true,
    maxLines: 500
  }
)
```

### Generate Changelog

Create changelog from git history:

```
mcp_brain-mcp_generate_changelog(
  directory: "C:/Users/Twisted/Desktop/Nexus-02",
  limit: 20
)
```

---

## Workflow Management

### List Available Workflows

```
mcp_brain-mcp_workflow_list(
  directory: "C:/Users/Twisted/Desktop/Nexus-02",
  includeBuiltIn: true
)
```

### Create Custom Workflow

```
mcp_brain-mcp_workflow_create(
  category: "development",
  name: "My Workflow",
  description: "Custom development workflow",
  directory: "...",
  customSteps: [
    { name: "Step 1", action: "...", description: "..." },
    { name: "Step 2", action: "...", description: "..." }
  ],
  tags: ["custom", "dev"]
)
```

### Execute Workflow

```
mcp_brain-mcp_workflow_execute(
  workflowId: "feature-dev",
  directory: "C:/Users/Twisted/Desktop/Nexus-02",
  parameters: { feature: "auth" }
)
```

---

## Git Operations

// turbo

### Smart Diff

Get AI-friendly diff summary:

```
mcp_brain-mcp_smart_diff(
  repoPath: "C:/Users/Twisted/Desktop/Nexus-02",
  base: "HEAD"
)
```

// turbo

### Get Changed Files

List modified files:

```
mcp_brain-mcp_get_changed_files()
```

### Watch for Changes

Monitor file system:

```
mcp_brain-mcp_watch_changes(
  directory: "C:/Users/Twisted/Desktop/Nexus-02",
  patterns: ["**/*.ts", "**/*.tsx"]
)
```

---

## Recommended Session Workflow

1. **Start Session**: Check `agentos_status` for pending tasks
2. **Plan Work**: Use `agentos_task(action: "list")` to prioritize
3. **Analyze**: Run `analyze_architecture` or `search_code` as needed
4. **Execute**: Complete tasks and mark done with
   `agentos_task(action: "complete")`
5. **Document**: Use `generate_changelog` or `generate_docs` to update docs
6. **End Session**: Store key learnings with
   `agentos_memory(action: "remember")`
