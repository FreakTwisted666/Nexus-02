param(
  [ValidateSet("Setup/Initialize", "Plan Feature", "Review Architecture", "Debug/Recovery")]
  [string]$Objective = "Setup/Initialize",

  [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path,

  [string]$Node20Prefix = "C:\Users\Twisted\AppData\Local\nvm\v20.11.1",

  [bool]$NoMcp = $true,

  [ValidateSet("text", "stream-json", "json")]
  [string]$OutputFormat = "stream-json",

  [switch]$IncludePartialMessages,

  [int]$TimeoutSeconds = 600,

  [switch]$DryRun
)

$ErrorActionPreference = "Stop"

Set-Location $RepoRoot

if (Test-Path $Node20Prefix) {
  $env:Path = "$Node20Prefix;$env:Path"
}

$mcpConfigPath = Join-Path $RepoRoot ".agentos\mcp\empty.mcp.json"
if ($NoMcp) {
  New-Item -ItemType Directory -Force -Path (Split-Path $mcpConfigPath -Parent) | Out-Null
  @"
{
  "mcpServers": {}
}
"@ | Set-Content -Path $mcpConfigPath -Encoding UTF8
}

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$reportsDir = Join-Path $RepoRoot ".agentos\reports"
New-Item -ItemType Directory -Force -Path $reportsDir | Out-Null
$logPath = Join-Path $reportsDir "claude-orchestrator-$timestamp.log"

$prompt = @"
/orchestrator

Objective: $Objective

[ACTION] Complete backend/AI pending tasks from AgentOS ExecPlan
[ROLE] Senior backend + AI engineer (Convex + Genkit)
[CONTEXT]
- ExecPlan: .agentos/plans/execplan-remaining-12-tasks-2026-01-19.md
- Pending tasks: .agentos/tasks.json (if MCP tooling is unavailable, update this file directly when marking tasks complete)
- ORS integration: ai/tools/externalApiTools.ts, convex/lib/openrouteService.ts (and any related helper modules/scripts)
- AI flows: ai/flows/* (autoDispatchFlow, managerAssistantFlow, etc.)
- Company config + budgets: convex/companies/* (aiConfig, budget, limits), convex/actions/*
- RAG seeding: convex/knowledge_docs* and/or ai/scripts used for seeding/embeddings

[SUCCESS]
1) mklkvmqbef9: ORS tool works end-to-end with real API calls (distance + optional traffic delay), robust error handling, and at least one automated test or runnable script that validates behavior (mocked OK if env not present).
2) mklkvymyiuv: BYOK supported: flows use company.aiConfig.customApiKey when present, else default GEMINI_API_KEY; never log keys.
3) mklkvz37mnc: AI rate limiting enforced in Convex actions/flows: check company budget and hourly call limits; return clear error message + code; update usage counters.
4) mklkvxsml34: RAG knowledge seeding script exists and is idempotent; documents + embeddings inserted into knowledge_docs table; includes Manila traffic + vehicle maintenance starter content.
5) Update .agentos/tasks.json to mark tasks complete when done; append any stable facts to .agentos/memory/memory.json.

[CONSTRAINTS]
- Do not touch UI (apps/*) unless unavoidable for compilation.
- Keep changes minimal and focused; no unrelated refactors.
- If external keys are missing, provide mocked tests and clear setup steps without adding secrets.

[VERIFICATION]
- Prefer targeted tests or scripts; include commands using Node 20 PATH prefix.
"@

$args = @(
  "-p",
  "--permission-mode", "bypassPermissions",
  "--dangerously-skip-permissions",
  "--output-format", $OutputFormat
)

if ($IncludePartialMessages -and $OutputFormat -eq "stream-json") {
  $args += @("--include-partial-messages")
}

if ($NoMcp) {
  $args += @("--strict-mcp-config", "--mcp-config", $mcpConfigPath)
}

if ($DryRun) {
  "RepoRoot=$RepoRoot" | Tee-Object -FilePath $logPath
  "Node=$(node -v)" | Tee-Object -FilePath $logPath -Append
  "McpConfig=$mcpConfigPath (NoMcp=$NoMcp)" | Tee-Object -FilePath $logPath -Append
  "Command: claude $($args -join ' ') <prompt>" | Tee-Object -FilePath $logPath -Append
  "Log: $logPath" | Tee-Object -FilePath $logPath -Append
  exit 0
}

@(
  "RepoRoot=$RepoRoot",
  "Node=$(node -v)",
  "Objective=$Objective",
  "NoMcp=$NoMcp",
  "McpConfig=$mcpConfigPath",
  "Log=$logPath",
  ""
) | Set-Content -Path $logPath -Encoding UTF8

$errPath = Join-Path $reportsDir "claude-orchestrator-$timestamp.stderr.log"

$escapeArg = {
  param([string]$a)
  if ($null -eq $a) { return '""' }
  if ($a -match '[\s"]') {
    return '"' + ($a -replace '"', '""') + '"'
  }
  return $a
}

$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = "cmd.exe"
$escapedArgs = $args | ForEach-Object { & $escapeArg $_ }
$psi.Arguments = "/c claude " + ($escapedArgs -join " ")
$psi.WorkingDirectory = $RepoRoot
$psi.RedirectStandardInput = $true
$psi.RedirectStandardOutput = $true
$psi.RedirectStandardError = $true
$psi.UseShellExecute = $false
$psi.CreateNoWindow = $true

$proc = New-Object System.Diagnostics.Process
$proc.StartInfo = $psi

if (-not $proc.Start()) {
  throw "Failed to start claude process"
}

$proc.StandardInput.Write($prompt)
$proc.StandardInput.Close()

$stdout = $proc.StandardOutput.ReadToEndAsync()
$stderr = $proc.StandardError.ReadToEndAsync()

if (-not $proc.WaitForExit($TimeoutSeconds * 1000)) {
  try { $proc.Kill($true) } catch {}
  Add-Content -Path $logPath -Encoding UTF8 -Value "`n[runner] Timeout after ${TimeoutSeconds}s; killed claude process."
  throw "Claude timed out after ${TimeoutSeconds}s. See: $logPath and $errPath"
}

$outText = $stdout.Result
$errText = $stderr.Result

if ($outText) { Add-Content -Path $logPath -Encoding UTF8 -Value $outText }
if ($errText) { Set-Content -Path $errPath -Encoding UTF8 -Value $errText }

if ($proc.ExitCode -ne 0) {
  throw "Claude exited with code $($proc.ExitCode). See: $logPath and $errPath"
}
