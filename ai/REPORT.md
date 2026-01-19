# Codebase Investigation Report: ai

## 1. Configuration Requirements
- **Required Environment Variables**:
  - `GEMINI_API_KEY`: Primary AI Model Access.
  - `FIREBASE_PROJECT_ID`: Telemetry & Tracing.
- **Optional / Feature Flags**:
  - `OPENAI_API_KEY`: Fallback model access.
  - `ENABLE_GENKIT_TRACING`: Toggle for OpenTelemetry.
  - `NODE_ENV`: Environment context.
  - Feature Flags: `ENABLE_AI_AUTO_DISPATCH`, `ENABLE_FRAUD_DETECTION`, etc.

## 2. Heavy Logic & Prompts
- **Prompts**:
  - Managed via DotPrompt in `ai/prompts/`.
  - `assistant-system.prompt` and `dispatch-optimizer.prompt` are complex chain-of-thought prompts but are well-structured.
- **Flows**:
  - `ai/flows/autoDispatch.ts`: Main logic hub for dispatch optimization.
  - `ai/flows/fraudDetection.ts`: Integrates multiple tools.

## 3. High Complexity Areas (Updated via Brain MCP)
- `ai/flows/managerAssistant.ts`: High complexity in intent detection (24) and prompt building (21).
- `ai/otel/instrumentation.ts`: High complexity (23) due to tracing wrapper logic.
- `ai/rag/traffic/prediction.ts`: High complexity (20) in traffic prediction logic.

**Recommendation:**
- `managerAssistant.ts` logic could be simplified or split into specialized intent handlers.