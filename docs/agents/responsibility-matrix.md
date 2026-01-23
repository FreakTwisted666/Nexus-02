# Responsibility Matrix: Agent vs Task Type

Comprehensive mapping of task types to recommended AI agents (Gemini CLI, Claude Code, Codex) for the NEXUS project.

**Purpose:** Eliminate decision fatigue and optimize for quality by providing clear agent assignments for common task types.

---

## 📊 Master Responsibility Matrix

### Legend

| Symbol | Meaning |
|--------|---------|
| ✅ **Primary** | Best agent for this task type |
| ⚠️ **Secondary** | Can handle but not ideal |
| ❌ **Not Recommended** | Avoid using this agent |

---

## Frontend Development

| Task Type | Gemini CLI | Claude Code | Codex | Notes |
|-----------|------------|-------------|-------|-------|
| **New Screen Creation** | ✅ Primary | ⚠️ Secondary | ❌ Not Recommended | Gemini excels at UI/UX with visual verification |
| **Component Design** | ✅ Primary | ⚠️ Secondary | ❌ Not Recommended | Gemini understands component hierarchies |
| **Styling & Layout** | ✅ Primary | ⚠️ Secondary | ❌ Not Recommended | Gemini strong with NativeWind/Tailwind |
| **UI Bug Fixes** | ✅ Primary | ⚠️ Secondary | ❌ Not Recommended | Gemini can visualize component tree |
| **Navigation Setup** | ✅ Primary | ⚠️ Secondary | ❌ Not Recommended | Gemini understands React Navigation patterns |
| **Form Implementation** | ✅ Primary | ⚠️ Secondary | ❌ Not Recommended | Gemini good at form validation and UX |
| **Animation/Gestures** | ✅ Primary | ⚠️ Secondary | ❌ Not Recommended | Gemini understands React Native Animated API |
| **Responsive Design** | ✅ Primary | ⚠️ Secondary | ❌ Not Recommended | Gemini can reason about different screen sizes |

---

## Backend Development

| Task Type | Gemini CLI | Claude Code | Codex | Notes |
|-----------|------------|-------------|-------|-------|
| **Convex Queries** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude best for backend logic |
| **Convex Mutations** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude handles data transformations well |
| **Convex Actions** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude good at external API integration |
| **Schema Design** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude excels at data modeling |
| **Database Migrations** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex better for systematic migrations |
| **Auth Implementation** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude strong at security patterns |
| **RBAC Logic** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude good at permission modeling |
| **API Design** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude excels at API architecture |

---

## AI/ML Development

| Task Type | Gemini CLI | Claude Code | Codex | Notes |
|-----------|------------|-------------|-------|-------|
| **Genkit Flow Creation** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude understands AI orchestration |
| **Prompt Engineering** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude good at prompt design |
| **Tool Definition** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude handles function calling well |
| **RAG Implementation** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude strong at vector search patterns |
| **AI Testing** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex better for systematic testing |
| **Cost Optimization** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude good at analyzing token usage |
| **Model Selection** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude understands model tradeoffs |

---

## Testing & Quality

| Task Type | Gemini CLI | Claude Code | Codex | Notes |
|-----------|------------|-------------|-------|-------|
| **Unit Tests** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex systematic and thorough |
| **Integration Tests** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex handles complex test scenarios |
| **E2E Tests (Detox)** | ⚠️ Secondary | ⚠️ Secondary | ✅ Primary | Codex best for structured E2E workflows |
| **Test Fixtures** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude good at data generation |
| **Mocking** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude understands mocking patterns |
| **Coverage Analysis** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex systematic at gap analysis |
| **Performance Testing** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex good at benchmarking |
| **Regression Testing** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex ensures thorough coverage |

---

## Infrastructure & DevOps

| Task Type | Gemini CLI | Claude Code | Codex | Notes |
|-----------|------------|-------------|-------|-------|
| **CI/CD Setup** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex excels at workflow configuration |
| **Git Hooks** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex good at hook scripting |
| **Docker Configuration** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex handles multi-step setup |
| **Environment Setup** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex systematic at configuration |
| **Deployment Scripts** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex good at automation |
| **Monitoring Setup** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex handles observability config |
| **Security Scanning** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex systematic at vulnerability checks |

---

## Code Quality & Maintenance

| Task Type | Gemini CLI | Claude Code | Codex | Notes |
|-----------|------------|-------------|-------|-------|
| **Linting Setup** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex good at ESLint configuration |
| **Formatting Setup** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex handles Prettier config |
| **Type Safety Fixes** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude good at TypeScript refactoring |
| **Code Review** | ⚠️ Secondary | ✅ Primary | ⚠️ Secondary | Claude excels at code analysis |
| **Refactoring** | ⚠️ Secondary (if UI) | ✅ Primary | ⚠️ Secondary | Depends on UI involvement |
| **Documentation** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude best at writing docs |
| **JSDoc Generation** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude good at documentation |
| **TODO Cleanup** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude handles prioritization |

---

## Debugging & Problem Solving

| Task Type | Gemini CLI | Claude Code | Codex | Notes |
|-----------|------------|-------------|-------|-------|
| **Quick Bug Fixes** | ⚠️ Secondary (if UI) | ✅ Primary | ⚠️ Secondary | Claude fast and flexible |
| **Complex Debugging** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex systematic at root cause analysis |
| **Performance Issues** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex good at profiling and optimization |
| **Race Conditions** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex handles concurrency issues |
| **Memory Leaks** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex systematic at leak detection |
| **UI Bugs** | ✅ Primary | ⚠️ Secondary | ❌ Not Recommended | Gemini can visualize issues |
| **Logic Errors** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude good at reasoning |

---

## Architecture & Design

| Task Type | Gemini CLI | Claude Code | Codex | Notes |
|-----------|------------|-------------|-------|-------|
| **System Design** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude excels at architecture |
| **API Design** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude good at interface design |
| **Data Modeling** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude strong at schema design |
| **Component Architecture** | ✅ Primary (if UI) | ✅ Primary | ❌ Not Recommended | Depends on UI involvement |
| **Security Design** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude understands security patterns |
| **Scalability Planning** | ❌ Not Recommended | ✅ Primary | ⚠️ Secondary | Claude good at growth planning |
| **Migration Strategy** | ❌ Not Recommended | ⚠️ Secondary | ✅ Primary | Codex systematic at migrations |

---

## 🎯 Task Type Categories

### Category 1: UI-Heavy Tasks
**Primary Agent:** Gemini CLI

Tasks that involve:
- Visual components
- User interface design
- Layout and styling
- Component hierarchies
- Screen navigation

**Examples:**
- Create new screen for Manager app
- Fix layout bug in Driver app
- Redesign shipment card component
- Implement responsive navigation

---

### Category 2: Backend Logic Tasks
**Primary Agent:** Claude Code

Tasks that involve:
- Data transformations
- Business logic
- API design
- Database operations
- Authentication/authorization

**Examples:**
- Implement Convex mutation for shipment updates
- Design RBAC system
- Create API for fraud detection
- Optimize database queries

---

### Category 3: Infrastructure & Systematic Tasks
**Primary Agent:** Codex

Tasks that involve:
- Multi-step workflows
- Configuration files
- Testing infrastructure
- CI/CD pipelines
- Systematic verification

**Examples:**
- Set up GitHub Actions
- Configure Git hooks
- Write comprehensive test suite
- Debug complex race condition

---

## 🔄 Hybrid Task Assignments

Some tasks require multiple agents working together.

### Pattern 1: UI + Backend Feature

**Example:** Implement real-time driver tracking

| Phase | Agent | Responsibility |
|-------|-------|----------------|
| 1. Backend | Claude Code | Implement Convex query for driver locations |
| 2. Frontend | Gemini CLI | Create LiveMapScreen with real-time updates |
| 3. Testing | Codex | Write E2E tests for tracking feature |

### Pattern 2: Infrastructure + Implementation

**Example:** Add new AI flow with testing

| Phase | Agent | Responsibility |
|-------|-------|----------------|
| 1. Setup | Codex | Configure Genkit testing infrastructure |
| 2. Implementation | Claude Code | Implement AI flow and tools |
| 3. UI Integration | Gemini CLI | Add UI for triggering flow |
| 4. Verification | Codex | Systematic testing and validation |

### Pattern 3: Refactoring + Quality

**Example:** Improve code quality across codebase

| Phase | Agent | Responsibility |
|-------|-------|----------------|
| 1. Audit | Codex | Run linting and identify violations |
| 2. Backend Fixes | Claude Code | Fix Convex and AI code |
| 3. Frontend Fixes | Gemini CLI | Fix UI components and screens |
| 4. Verification | Codex | Verify all fixes and run tests |

---

## 🔍 Decision Factors

When choosing an agent, consider:

### 1. **UI Involvement**
- **High UI involvement** → Gemini CLI
- **No UI involvement** → Claude Code or Codex

### 2. **Task Complexity**
- **Simple (< 1 hour)** → Claude Code
- **Medium (1-3 hours)** → Claude Code or Gemini (if UI)
- **Complex (3+ hours)** → Codex or Gemini (if UI-heavy)

### 3. **Workflow Structure**
- **Flexible requirements** → Claude Code
- **Strict workflow** → Codex
- **Visual verification needed** → Gemini CLI

### 4. **Component Ownership**
- **apps/nexus/** → Gemini CLI (single app with role-based UI)
- **apps/manager or apps/driver** → Gemini CLI (legacy reference only)
- **convex/ or ai/** → Claude Code
- **.github/ or .husky/** → Codex

---

## 📚 References

- **Related Documentation:**
  - [Agent Profiles](./agent-profiles.md)
  - [Decision Tree](./decision-tree.md)

- **Workflows:**
  - [ai-feature.md](../../.agent/workflows/ai-feature.md)
  - [convex-feature.md](../../.agent/workflows/convex-feature.md)
  - [mobile-screen.md](../../.agent/workflows/mobile-screen.md)
  - [debug.md](../../.agent/workflows/debug.md)

---

## 🔄 Maintenance

Update this matrix when:
- New task types emerge
- Agent capabilities change
- Team discovers new patterns
- Coordination strategies evolve

**Last Updated:** January 2026  
**Owner:** Development Team
