# NEXUS AI Module

Google Genkit-powered AI orchestration for the NEXUS Fleet Management Platform.

## Overview

This module provides production-grade AI workflows for:
- **Auto-Dispatch**: Optimal driver-to-shipment assignment
- **Fraud Detection**: GPS anomaly and teleportation detection
- **Predictive Maintenance**: Vehicle service prediction using RAG
- **Route Optimization**: Multi-stop route planning
- **Manager Assistant**: Conversational AI for fleet operations

## Tech Stack

- **Framework**: Google Genkit 1.25+
- **Primary Model**: Gemini 2.0 Flash (cost-effective, multimodal)
- **Secondary Model**: Gemini 1.5 Pro (complex reasoning)
- **Fallback Model**: Gemini 1.5 Flash
- **Observability**: Firebase + OpenTelemetry
- **Prompt Management**: DotPrompt templates

## Quick Start

### 1. Install Dependencies

```bash
cd ai
npm install
```

### 2. Configure Environment

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env and add your API keys
# Required: GEMINI_API_KEY, FIREBASE_PROJECT_ID
```

### 3. Start Genkit DevUI

```bash
npm run genkit:dev
```

The DevUI will be available at: http://localhost:4000

### 4. Run with Convex

```bash
# Start Genkit with Convex dev server
npm run genkit:dev:convex
```

## Configuration

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | Yes | Google AI API key for Gemini models |
| `FIREBASE_PROJECT_ID` | Yes | Firebase project ID for telemetry |
| `OPENAI_API_KEY` | No | OpenAI API key for fallback models |
| `NODE_ENV` | No | Environment (development, production, test) |
| `ENABLE_GENKIT_TRACING` | No | Enable/disable telemetry (default: true) |

### Model Selection

The module automatically selects models based on task complexity:

```typescript
import { selectModel } from './genkit.config';

// For complex tasks (enterprise tier)
const model = selectModel('enterprise', 'high'); // Gemini 1.5 Pro

// For standard tasks
const model = selectModel('pro', 'medium'); // Gemini 2.0 Flash

// For simple tasks
const model = selectModel('free', 'low'); // Gemini 2.0 Flash
```

## Development

### Type Checking

```bash
npm run typecheck
```

### Building

```bash
npm run build
```

### Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## Project Structure

```
ai/
├── genkit.config.ts       # Genkit initialization and configuration
├── package.json           # Dependencies and scripts
├── tsconfig.json          # TypeScript configuration
├── .env.example           # Environment variables template
├── README.md              # This file
├── flows/                 # AI workflow implementations
│   ├── autoDispatch.ts
│   ├── fraudDetection.ts
│   ├── predictiveMaintenance.ts
│   └── managerAssistant.ts
├── tools/                 # LLM-callable functions
│   ├── convexTools.ts
│   ├── externalApiTools.ts
│   └── validationTools.ts
├── prompts/               # DotPrompt templates
│   ├── dispatch-optimizer.prompt
│   ├── fraud-classifier.prompt
│   └── assistant-system.prompt
└── rag/                   # Knowledge retrieval
    ├── trafficPatterns.ts
    ├── maintenanceGuides.ts
    └── regulations.ts
```

## Usage in Convex Actions

```typescript
// convex/actions/dispatch.ts
import { ai } from '../../ai/genkit.config';
import { autoDispatchFlow } from '../../ai/flows/autoDispatch';

export const getRecommendations = action(async (ctx, args) => {
  const result = await autoDispatchFlow({
    companyId: args.companyId,
    timeWindow: '2 hours',
    maxRecommendations: 3,
  });

  return result.recommendations;
});
```

## Error Handling

All Genkit flows include built-in error handling:

```typescript
import { handleGenkitError } from '../genkit.config';

try {
  const result = await myFlow(input);
} catch (error) {
  handleGenkitError(error, {
    flowName: 'myFlow',
    companyId: 'comp_123',
    userId: 'user_456',
  });
}
```

## Observability

### Firebase Telemetry

All flow executions are automatically traced and logged to Firebase. View traces in:
- Firebase Console > Cloud Functions > Logs
- Genkit DevUI > Traces tab

### Workflow Logging

Each flow execution logs to the `ai_workflow_runs` table in Convex:

```typescript
{
  flowName: 'autoDispatchFlow',
  input: {...},
  output: {...},
  model: 'gemini-2.0-flash-exp',
  tokensUsed: { input: 100, output: 200, total: 300 },
  costUSD: 0.0017,
  latencyMs: 1234,
  status: 'success',
  timestamp: Date.now(),
}
```

## API Key Setup

### Google AI (Gemini)

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Add to `.env`: `GEMINI_API_KEY=AIzaSy...`

### Firebase

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Note your Project ID
3. Add to `.env`: `FIREBASE_PROJECT_ID=nexus-fleet-prod`

### OpenAI (Optional)

1. Go to [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create a new API key
3. Add to `.env`: `OPENAI_API_KEY=sk-...`

## Troubleshooting

### Genkit Won't Start

```bash
# Check if port 4000 is already in use
netstat -ano | findstr :4000

# Kill the process or change the port in genkit.config.ts
```

### API Key Errors

```bash
# Verify your API key format
# Gemini keys start with "AIza"
# OpenAI keys start with "sk-"
```

### TypeScript Errors

```bash
# Ensure all dependencies are installed
npm install

# Regenerate types
npm run build
```

## License

ISC

## Support

For issues or questions, please contact the NEXUS development team.
