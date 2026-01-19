# Duplicate Code Prevention Hook with Gemini CLI

## Overview
This hook prevents Claude from creating duplicate queries/functions by using **Gemini CLI** in headless mode to review code changes before they're saved.

## How It Works

1. **Detection**: Monitors file edits in specified directories (e.g., `queries/`)
2. **Analysis**: When Claude modifies a file, the hook:
   - Reads the new/modified content
   - Gathers all existing files in the watched directory
   - Calls Gemini CLI in headless mode with `--output-format json`
3. **Review**: Gemini analyzes and compares new code against existing code
4. **Feedback**: If duplicate found, exits with code 2 (blocks operation) and provides feedback to Claude
5. **Action**: Claude receives feedback and reuses existing code instead

## Prerequisites

### Install Gemini CLI
```bash
npm install -g @google/generative-ai-cli
# or
yarn global add @google/generative-ai-cli
```

### Configure Gemini CLI
```bash
# Set up your API key
gemini auth
```

Verify installation:
```bash
gemini --version
```

## Installation

### 1. Create Hook Script
Save the hook script as `hooks/deduplicate_hook.js`

### 2. Configure Hook
Add to `.claude/settings.local.json`:

```json
{
  "hooks": {
    "post-tool use": [
      {
        "matcher": "edit|write",
        "command": "node ./hooks/deduplicate_hook.js"
      }
    ]
  }
}
```

### 3. Customize Watch Directory
Edit the `WATCH_DIRECTORY` constant in the hook script:

```javascript
// Watch only queries folder
const WATCH_DIRECTORY = 'queries';

// Or watch multiple directories (requires code modification)
const WATCH_DIRECTORIES = ['queries', 'utils', 'services'];
```

### 4. Set Permissions
Make the hook executable:
```bash
chmod +x hooks/deduplicate_hook.js
```

### 5. Restart Claude Code
Hooks require Claude Code restart to take effect.

## How Gemini CLI Integration Works

### Command Structure
```bash
gemini --prompt "your prompt here" --output-format json
```

### Response Format
Gemini CLI returns JSON with this structure:
```json
{
  "response": "The actual AI-generated response text",
  "stats": {
    "models": { /* token usage stats */ },
    "tools": { /* tool usage stats */ }
  }
}
```

### Hook Processing Flow
1. Hook calls Gemini CLI in headless mode
2. Gemini returns JSON with duplicate analysis in the `response` field
3. Hook parses the `response` field to extract the duplicate detection result
4. If duplicate found, hook blocks with exit code 2 and sends error to Claude

## Configuration Options

### Watch Specific File Types
Modify the `getExistingFiles` function:

```javascript
} else if (entry.name.match(/\.(ts|js|sql|py|java)$/)) {
  // Add/remove extensions as needed
```

### Adjust Gemini Model
Modify the Gemini CLI command to use specific models:

```javascript
const command = `gemini --prompt ${escapeShellArg(prompt)} --output-format json --model gemini-2.0-flash-exp`;
```

Available models:
- `gemini-2.0-flash-exp` (fast, recommended for hooks)
- `gemini-2.5-pro` (more accurate, slower)
- `gemini-2.5-flash` (balanced)

### Adjust Timeout
Change the timeout for Gemini CLI execution:

```javascript
exec(command, { 
  maxBuffer: 10 * 1024 * 1024,
  timeout: 30000 // 30 seconds (increase if needed)
}, ...)
```

### Adjust Duplicate Threshold
Modify the prompt to be more or less strict:

```javascript
const prompt = `
...
Only flag as duplicate if it's doing the EXACT SAME THING with 90%+ similarity.
Allow variations in implementation approach.
Allow different function names or parameter orders.
`;
```

## Trade-offs

### Benefits
✅ Prevents code duplication automatically  
✅ Maintains cleaner codebase  
✅ Encourages code reuse  
✅ Uses Gemini CLI (Google's AI) for analysis  
✅ No additional SDK dependencies needed

### Costs
❌ **Additional Time**: Each check takes 2-5 seconds  
❌ **API Costs**: Each duplicate check uses Gemini API tokens  
❌ **Complexity**: More moving parts in development workflow  
❌ **Dependency**: Requires Gemini CLI installed and configured

### Recommendation
**Only watch critical directories** where duplication is a real problem:
- ✅ Database queries folder (`queries/`)
- ✅ Utility functions (`utils/`)
- ✅ Core business logic (`services/`, `core/`)

Don't watch:
- ❌ Component files (often similar but unique)
- ❌ Test files
- ❌ Configuration files
- ❌ Generated code

## Example Workflow

1. You ask Claude: "Create a new query to fetch user data"
2. Claude creates `queries/getUserData.ts`
3. **Hook intercepts** the file write operation
4. **Gemini CLI analyzes** the new code against existing queries
5. **Finds** existing `queries/fetchUserInfo.ts` that does the same thing
6. **Blocks** the operation with exit code 2
7. **Claude receives** stderr feedback: "Duplicate found in fetchUserInfo.ts"
8. **Claude revises**: Uses existing query instead

## Troubleshooting

### Hook Not Running
```bash
# Verify Claude Code was restarted
# Check hook file permissions
ls -la hooks/deduplicate_hook.js

# Ensure Node.js is in PATH
which node

# Test hook manually
echo '{"tool_name":"edit","tool_input":{"path":"queries/test.ts"}}' | node hooks/deduplicate_hook.js
```

### Gemini CLI Not Found
```bash
# Verify Gemini CLI is installed
gemini --version

# Check PATH
which gemini

# Reinstall if needed
npm install -g @google/generative-ai-cli
```

### Authentication Issues
```bash
# Re-authenticate
gemini auth

# Verify authentication
gemini --prompt "test" --output-format json
```

### Too Many False Positives
- Adjust the duplicate detection prompt to be less strict
- Increase similarity threshold in prompt
- Add file path exclusions for specific patterns
- Use more specific watch directories

### Performance Issues
```bash
# Use faster Gemini model
--model gemini-2.0-flash-exp

# Increase timeout for large codebases
timeout: 60000 // 60 seconds

# Limit watched directories
const WATCH_DIRECTORY = 'queries'; // Only one critical dir
```

### JSON Parsing Errors
If you see parsing errors, check Gemini's raw output:
```javascript
console.error(`Raw Gemini output: ${stdout}`);
```

The hook handles this by logging the error and allowing the operation (exit 0) to prevent blocking on hook failures.

## Advanced: Multiple Watch Directories

To watch multiple directories, modify the hook:

```javascript
const WATCH_DIRECTORIES = ['queries', 'utils', 'services'];

// In the main handler
const isInWatchedDir = WATCH_DIRECTORIES.some(dir => 
  filePath && filePath.includes(dir)
);

if (!isInWatchedDir) {
  process.exit(0);
  return;
}
```

## Performance Optimization

### Cache Gemini Responses
```javascript
const analysisCache = new Map();
const crypto = require('crypto');

function hashContent(content) {
  return crypto.createHash('md5').update(content).digest('hex');
}

async function checkForDuplicates(newContent, existingFiles, newFilePath) {
  const cacheKey = hashContent(newContent);
  
  if (analysisCache.has(cacheKey)) {
    return analysisCache.get(cacheKey);
  }
  
  const result = await runGeminiAnalysis(newContent, existingFiles, newFilePath);
  
  // Cache for 5 minutes
  analysisCache.set(cacheKey, result);
  setTimeout(() => analysisCache.delete(cacheKey), 5 * 60 * 1000);
  
  return result;
}
```

### Limit File Size
```javascript
const MAX_FILE_SIZE = 50000; // 50KB

async function getExistingFiles(directory, excludePath) {
  // ... existing code ...
  
  const stats = await fs.stat(fullPath);
  if (stats.size > MAX_FILE_SIZE) {
    continue; // Skip large files
  }
  
  // ... rest of code ...
}
```

## Comparison: Gemini CLI vs Claude SDK

| Feature | Gemini CLI | Claude SDK |
|---------|-----------|------------|
| Installation | `npm install -g @google/generative-ai-cli` | `npm install @claude/sdk` |
| API Provider | Google Gemini | Anthropic Claude |
| JSON Output | Built-in `--output-format json` | Manual parsing needed |
| Speed | Fast (gemini-2.0-flash) | Variable |
| Setup | `gemini auth` | API key in code |
| Cost | Google pricing | Anthropic pricing |

## Summary

This hook creates an **automated code review system** using **Gemini CLI** that prevents duplicate code by:

1. Watching specific directories (queries, utils, services)
2. Using Gemini AI to compare new code against existing code
3. Blocking duplicates with actionable feedback via exit code 2
4. Guiding Claude to reuse existing code

**Key Advantages of Gemini CLI:**
- ✅ Simple headless mode with `--prompt` and `--output-format json`
- ✅ No additional SDK dependencies
- ✅ Built-in JSON parsing
- ✅ Easy authentication with `gemini auth`
- ✅ Fast with gemini-2.0-flash model

**Use sparingly** on critical directories where duplication is costly. The time/cost trade-off is worth it for maintaining a clean, DRY codebase in production applications.