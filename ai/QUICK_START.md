# Genkit Configuration - Quick Reference

## Setup Commands

### Initial Setup
```bash
cd ai
npm install
cp .env.example .env
# Edit .env with your API keys
```

### Development
```bash
# Start Genkit DevUI
npm run genkit:dev

# Start with Convex
npm run genkit:dev:convex

# Type checking
npm run typecheck

# Verify configuration
npm run verify
```

### Testing
```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage
```

## Configuration Quick Reference

### Models Available
```typescript
import { models, selectModel } from './genkit.config';

// Pre-configured models
models.primary    // gemini-2.0-flash-exp (default)
models.pro        // gemini-1.5-pro (complex reasoning)
models.fallback   // gemini-1.5-flash (backup)

// Dynamic selection
const model = selectModel('pro', 'high');
```

### Environment Variables
```bash
# Required
GEMINI_API_KEY=AIzaSy...
FIREBASE_PROJECT_ID=nexus-fleet-prod

# Optional
OPENAI_API_KEY=sk-...
NODE_ENV=development
ENABLE_GENKIT_TRACING=true
```

### Import Patterns
```typescript
// Main configuration
import { ai, models, selectModel } from './genkit.config';

// Error handling
import { handleGenkitError } from './genkit.config';

// Utilities
import {
  haversineDistance,
  calculateGeminiCost,
  retryWithBackoff,
} from './lib/utils';
```

### Basic Flow Template
```typescript
import { ai } from './genkit.config';
import { z } from 'zod';

export const myFlow = ai.defineFlow(
  {
    name: 'myFlow',
    inputSchema: z.object({
      companyId: z.string(),
      data: z.string(),
    }),
    outputSchema: z.object({
      result: z.string(),
      confidence: z.number(),
    }),
  },
  async (input) => {
    // Your flow logic here
    return {
      result: 'Success',
      confidence: 0.95,
    };
  }
);
```

### Error Handling Pattern
```typescript
import { handleGenkitError } from './genkit.config';

try {
  const result = await myFlow(input);
} catch (error) {
  handleGenkitError(error, {
    flowName: 'myFlow',
    companyId: input.companyId,
    userId: 'user_123',
  });
}
```

### Cost Calculation
```typescript
import { calculateGeminiCost } from './lib/utils';

const cost = calculateGeminiCost(
  'gemini-2.0-flash-exp',
  1000,  // input tokens
  500    // output tokens
);
// Returns: ~0.000225 USD
```

### GPS Utilities
```typescript
import { haversineDistance, formatDistance } from './lib/utils';

// Calculate distance
const distance = haversineDistance(14.5995, 120.9842, 14.6091, 121.0223);

// Format for display
const formatted = formatDistance(distance); // "5.2km"
```

## DevUI Access

When `npm run genkit:dev` is running:
- **DevUI**: http://localhost:4000
- **Flows**: Test and debug flows interactively
- **Traces**: View Firebase telemetry traces
- **Prompts**: Manage DotPrompt templates

## Common Patterns

### Call from Convex Action
```typescript
// convex/actions/myAction.ts
import { myFlow } from '../../ai/flows/myFlow';
import { action } from './_generated/server';

export const runMyFlow = action(async (ctx, args) => {
  const result = await myFlow({
    companyId: args.companyId,
    data: args.data,
  });
  return result;
});
```

### Model Selection by Complexity
```typescript
import { selectModel } from './genkit.config';

const getModel = (complexity: 'low' | 'medium' | 'high') => {
  return selectModel('pro', complexity);
};
```

### Retry with Backoff
```typescript
import { retryWithBackoff } from './lib/utils';

const result = await retryWithBackoff(
  async () => await riskyOperation(),
  3,      // max retries
  1000    // base delay (ms)
);
```

## Configuration Status

Check current configuration:
```typescript
import { getConfigStatus } from './genkit.config';

const status = getConfigStatus();
console.log(status);
// {
//   environment: 'development',
//   firebaseProjectId: 'nexus-fleet-prod',
//   geminiConfigured: true,
//   telemetryEnabled: true,
//   primaryModel: 'gemini-2.0-flash-exp',
//   fallbackModel: 'gemini-1.5-flash',
//   devUiPort: 4000
// }
```

## File Locations

```
ai/
├── genkit.config.ts          # Main configuration
├── lib/utils.ts              # Utility functions
├── flows/                    # Flow implementations
├── tools/                    # LLM-callable tools
├── prompts/                  # DotPrompt templates
├── rag/                      # Knowledge base
├── scripts/                  # Helper scripts
└── package.json              # Dependencies
```

## Troubleshooting

### Port Already in Use
```bash
# Find process on port 4000
netstat -ano | findstr :4000

# Kill process or change port in genkit.config.ts
```

### TypeScript Errors
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install

# Regenerate types
npm run typecheck
```

### API Key Issues
```bash
# Verify key format
# Gemini: starts with "AIza"
# OpenAI: starts with "sk-"

# Test configuration
npm run verify
```

## Next Steps

1. Create your first flow in `flows/`
2. Add tools in `tools/` for Convex access
3. Create prompts in `prompts/` with `.prompt` files
4. Test in DevUI at http://localhost:4000
5. Integrate with Convex actions

## Resources

- **Genkit Docs**: https://firebase.google.com/docs/genkit
- **Gemini API**: https://ai.google.dev/docs
- **Project README**: `./README.md`
- **Implementation Summary**: `./IMPLEMENTATION_SUMMARY.md`
