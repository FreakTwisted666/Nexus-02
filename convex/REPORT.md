# Codebase Investigation Report: convex

## 1. Backend Configuration Requirements
- **Secrets & Environment Variables**:
  - `GEMINI_API_KEY`: Required for AI processing and Genkit flows.
  - `FIREBASE_PROJECT_ID`: Required for Firebase integration (telemetry).
  - `CLERK_SECRET_KEY` & `CLERK_JWT_ISSUER`: Critical for JWT validation and identity management (`convex/lib/auth.ts`).
  - `CONVEX_DEPLOY_KEY`: Standard deployment key.

## 2. Heavy Logic & Worker Candidates
The following features are compute-intensive and suitable for offloading to the Genkit `ai` service or background workers:
- **AI Auto-Dispatch** (`convex/ai/autoDispatch.ts`): Complex assignment logic.
- **Fraud Detection** (`schema.ts` - `exceptions`): GPS log analysis for mock locations/VPNs.
- **Route Optimization** (`schema.ts` - `routes`): Pathfinding and optimization.
- **Predictive Maintenance** (`maintenance_reminders`): Mileage and status analysis.
- **RAG / Knowledge Base** (`knowledge_docs`): Vector embedding generation and search (768 dimensions).

## 3. High Complexity & Large Files (Updated via Brain MCP)
- `convex/lib/auth.ts`: ~650 lines. Handles RBAC, multi-tenancy, and security helpers.
- `convex/gps_logs/validation.ts`: Complexity Score: 16 (Validation logic is dense).