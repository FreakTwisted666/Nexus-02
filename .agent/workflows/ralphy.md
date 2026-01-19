---
description: Autonomous PRD task runner using Claude Code or Gemini CLI (Ralphy-style)
---

# Ralphy Workflow

Autonomous task runner that executes Brain MCP tasks using AI coding assistants in a loop until completion.

## Prerequisites
- Claude Code CLI (`claude`) with `/orchestrator` command
- Gemini CLI (`gemini`) installed
- Brain MCP configured with pending tasks

## Quick Start

### Option 1: Claude Code with /orchestrator (Recommended)
```powershell
// turbo-all
claude --dangerously-skip-permissions -p "/orchestrator Use Brain MCP to get pending tasks. Complete the first task, then mark it complete using mcp_brain-mcp_agentos_task with action 'complete'. Continue until all tasks are done."
```

### Option 2: Gemini CLI
```powershell
// turbo-all
gemini -p "Use Brain MCP to list pending tasks. Complete the first task, mark it complete with agentos_task action=complete. Repeat until done."
```

### Option 3: Alternating Agents
```powershell
# Claude - implementation pass
claude --dangerously-skip-permissions -p "/orchestrator Get 3 pending tasks from Brain MCP. Implement each. Mark complete."

# Gemini - review pass  
gemini -p "Review recent changes. Get next 3 pending tasks from Brain MCP. Implement. Mark complete."
```

## PowerShell Automation Script

Save as `ralphy.ps1`:

```powershell
# ralphy.ps1 - Autonomous Brain MCP task runner
param(
    [ValidateSet("claude", "gemini", "alternate")]
    [string]$Engine = "claude",
    [int]$MaxIterations = 20,
    [int]$TasksPerIteration = 1,
    [switch]$UseOrchestrator
)

$projectDir = "c:/Users/Twisted/Desktop/Nexus-02"
$iteration = 0

# Prompt templates
$claudePrompt = @"
/orchestrator
Use Brain MCP (mcp_brain-mcp_agentos_task) to:
1. List pending tasks for directory '$projectDir'
2. Pick the first $TasksPerIteration task(s)
3. Implement each task completely
4. Mark each done with: mcp_brain-mcp_agentos_task action='complete' taskId='<id>' directory='$projectDir'
5. Commit changes with descriptive message
"@

$geminiPrompt = @"
Use Brain MCP tools to:
1. Call agentos_task action=list status=pending directory=$projectDir
2. Complete the first $TasksPerIteration pending task(s)
3. Call agentos_task action=complete taskId=<id> directory=$projectDir
4. Commit changes
"@

while ($iteration -lt $MaxIterations) {
    $iteration++
    Write-Host "`n=== Iteration $iteration of $MaxIterations ===" -ForegroundColor Cyan
    
    # Check remaining tasks via Brain MCP
    $taskCheck = gemini -p "Use agentos_task action=list status=pending directory=$projectDir. Return ONLY the count of pending tasks as a number."
    Write-Host "Task check result: $taskCheck" -ForegroundColor Gray
    
    # Select engine for this iteration
    $currentEngine = switch ($Engine) {
        "alternate" { if ($iteration % 2 -eq 1) { "claude" } else { "gemini" } }
        default { $Engine }
    }
    
    Write-Host "Using engine: $currentEngine" -ForegroundColor Yellow
    
    # Execute
    if ($currentEngine -eq "claude") {
        $prompt = if ($UseOrchestrator) { $claudePrompt } else { $claudePrompt -replace "/orchestrator`n", "" }
        claude --dangerously-skip-permissions -p $prompt
    } else {
        gemini -p $geminiPrompt
    }
    
    Write-Host "Iteration $iteration complete. Waiting 3 seconds..." -ForegroundColor Green
    Start-Sleep -Seconds 3
}

Write-Host "`nRalphy complete after $iteration iterations." -ForegroundColor Magenta
```

## Usage Examples

```powershell
# Basic - Claude with orchestrator
./ralphy.ps1 -Engine claude -UseOrchestrator

# Gemini only
./ralphy.ps1 -Engine gemini -MaxIterations 10

# Alternating (Claude then Gemini)
./ralphy.ps1 -Engine alternate -TasksPerIteration 2

# Quick 5 tasks
./ralphy.ps1 -Engine claude -UseOrchestrator -MaxIterations 5
```

## Manual Single-Shot Commands

### Claude /orchestrator + Brain MCP
```powershell
claude --dangerously-skip-permissions -p "/orchestrator List Brain MCP pending tasks. Complete task ID 'mki40iw4rx7'. Mark it done."
```

### Gemini + Brain MCP
```powershell
gemini -p "Get pending tasks from Brain MCP. Complete the highest priority one. Mark complete."
```

## Brain MCP Task Commands Reference

```javascript
// List pending tasks
mcp_brain-mcp_agentos_task({ action: "list", directory: "c:/Users/Twisted/Desktop/Nexus-02", status: "pending" })

// Complete a task
mcp_brain-mcp_agentos_task({ action: "complete", directory: "c:/Users/Twisted/Desktop/Nexus-02", taskId: "mki40iw4rx7" })

// Add new task
mcp_brain-mcp_agentos_task({ action: "add", directory: "c:/Users/Twisted/Desktop/Nexus-02", description: "New task", priority: "high" })
```
