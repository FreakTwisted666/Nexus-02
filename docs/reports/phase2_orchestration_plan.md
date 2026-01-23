# Orchestration Plan: Phase 2 - JSDoc Documentation & TODO Resolution

**Epic:** Phase 2 - Documentation & Integration
**Date:** 2026-01-19
**Orchestrator:** Master Orchestrator (ULTRATHINK Mode)
**Status:** IN_PROGRESS

---

## Executive Summary

Phase 1 (Code Quality Foundation) was completed with zero violations. This plan orchestrates **Phase 2**, focusing on:

1. **Adding JSDoc to 15 complex functions** identified in `TYPE_SAFETY_DOCUMENTATION_REPORT.md`
2. **Resolving 6 Critical TODOs** related to Convex backend integration
3. **Resolving 8 High Priority TODOs** related to navigation and AI integration

**Total Tasks:** 29 items across 3 categories
**Estimated Effort:** ~53 hours
**Orchestration Strategy:** Parallel execution with sub-agents where possible

---

## Definition of Done

### Phase 2 Success Criteria:
- [ ] All 15 functions have TSDoc-compliant JSDoc
- [ ] All 14 TODO comments (6 Critical + 8 High) removed
- [ ] All Convex functions properly imported and connected
- [ ] Navigation implemented with React Navigation
- [ ] `npm run lint` passes with zero warnings
- [ ] `npm run type-check` passes with zero errors
- [ ] All changes committed with descriptive messages

---

## Part 1: JSDoc Documentation (15 Functions)

### Status: PENDING
**Agent:** 🚀 FULLSTACK-DEVELOPER
**Context:** Use templates from `TYPE_SAFETY_DOCUMENTATION_REPORT.md`
**Quality Gate:** All JSDoc passes `npm run lint` with no warnings

#### Convex GPS Module (9 functions)

**Files:**
- `convex/gps_logs/haversine.ts` - 5 functions
- `convex/gps_logs/validation.ts` - 4 functions

**Functions:**
1. `haversineDistance()` - Haversine formula for geospatial distance
2. `calculateSpeed()` - Speed calculation from GPS points
3. `detectTeleportation()` - Fraud detection algorithm
4. `calculateBearing()` - Navigation bearing calculation
5. `calculateMidpoint()` - GPS midpoint calculation
6. `validateLatitude()` - GPS validation
7. `validateLongitude()` - GPS validation
8. `validateCoordinates()` - Combined coordinate validation
9. `validateGPSLog()` - Complete GPS log validation

#### Convex Auth Module (5 functions)

**File:** `convex/lib/auth.ts`

**Functions:**
10. `requireRole()` - RBAC enforcement
11. `requireManager()` - Manager-only access
12. `requireDriver()` - Driver-only access
13. `requireAdmin()` - Admin-only access
14. `canAccessDriverData()` - Data access control

#### Convex Cost Tracking (1 function)

**File:** `convex/cost_tracking/index.ts`

**Functions:**
15. `checkExecutionAllowed()` - Budget enforcement before AI workflow execution

**JSDoc Requirements:**
- Use TSDoc standard format (`@param`, `@returns`, `@example`)
- Include `@throws` for functions that throw errors
- Add concrete examples for each function
- Document algorithm complexity for performance-critical functions
- Include edge cases in documentation

---

## Part 2: Critical TODOs (6 items)

### Status: PENDING
**Agent:** 🚀 FULLSTACK-DEVELOPER
**Dependencies:** None (all can run in parallel)
**Quality Gate:** All TODO comments removed, `npm run type-check` passes

#### Task 2.1: AuditLogViewerScreen Data Integration
**File:** `apps/manager/Screens/AuditLogViewerScreen.tsx:784`
**Action:** Replace mock data with `convex/audit_logs/listByCompany` query
**Steps:**
1. Read the file to understand current implementation
2. Check if Convex query exists: `convex/audit_logs/listByCompany.ts`
3. Import query: `import { api } from '@/convex/_generated/api'`
4. Replace mock data with `useQuery(api.audit_logs.listByCompany)`
5. Test with `npm run type-check`

#### Task 2.2: AICommandScreen AI Integration
**File:** `apps/manager/Screens/AICommandScreen.tsx:227`
**Action:** Connect to `convex/ai/runManagerAssistant` action
**Steps:**
1. Read the file to understand current implementation
2. Check if Convex action exists: `convex/ai/runManagerAssistant.ts`
3. Import action: `import { api } from '@/convex/_generated/api'`
4. Replace mock with `useAction(api.ai.runManagerAssistant)`
5. Test with `npm run type-check`

#### Task 2.3: LiveMapScreen Real-time Data
**File:** `apps/manager/Screens/LiveMapScreen.tsx:133`
**Action:** Connect to `convex/drivers/getActiveDrivers` query
**Steps:**
1. Read the file to understand current implementation
2. Check if Convex query exists: `convex/drivers/getActiveDrivers.ts`
3. Import query: `import { api } from '@/convex/_generated/api'`
4. Replace mock data with `useQuery(api.drivers.getActiveDrivers)`
5. Test with `npm run type-check`

#### Task 2.4: ChecklistScreen Vehicle Inspection
**File:** `apps/driver/Screens/ChecklistScreen.tsx:94`
**Action:** Submit to `convex/vehicles/createMaintenanceReminder` mutation
**Steps:**
1. Read the file to understand current implementation
2. Check if Convex mutation exists: `convex/vehicles/createMaintenanceReminder.ts`
3. Import mutation: `import { api } from '@/convex/_generated/api'`
4. Call mutation with proper parameters
5. Test with `npm run type-check`

#### Task 2.5: SettingsScreen Persistence (4 mutations)
**File:** `apps/manager/Screens/SettingsScreen.tsx:247-356`
**Action:** Connect all 4 Convex mutations for settings updates
**Steps:**
1. Read the file to identify all 4 TODO locations
2. Check if Convex mutations exist for each setting
3. Import mutations: `import { api } from '@/convex/_generated/api'`
4. Replace TODO comments with actual mutation calls
5. Test with `npm run type-check`

#### Task 2.6: User-Company Relationship Query
**File:** `convex/companies/getByUserId.ts:38`
**Action:** Implement proper user-company relationship query
**Steps:**
1. Read the file to understand current implementation
2. Review schema for user-company relationship
3. Implement query to fetch company by userId
4. Add proper TypeScript types
5. Test with `npm run type-check`

---

## Part 3: High Priority TODOs (8 items)

### Status: PENDING
**Agent:** 🚀 FULLSTACK-DEVELOPER
**Dependencies:** None (all can run in parallel)
**Quality Gate:** Navigation works, `npm run type-check` passes, no TODOs remaining

#### Task 3.1: DashboardScreen Auto-Dispatch Trigger
**File:** `apps/manager/Screens/DashboardScreen.tsx:294`
**Action:** Trigger `autoDispatchFlow` via Convex action
**Steps:**
1. Read the file to understand current implementation
2. Check if Convex action exists for auto-dispatch
3. Import action: `import { api } from '@/convex/_generated/api'`
4. Call action on button press
5. Test with `npm run type-check`

#### Task 3.2: DashboardScreen Navigation
**File:** `apps/manager/Screens/DashboardScreen.tsx:306`
**Action:** Navigate to ShipmentNewScreen
**Steps:**
1. Read the file to understand navigation structure
2. Check if ShipmentNewScreen exists
3. Implement navigation using React Navigation: `navigation.navigate('ShipmentNew')`
4. Test navigation manually or with Detox
5. Test with `npm run type-check`

#### Task 3.3: ShipmentListScreen Navigation
**File:** `apps/manager/Screens/ShipmentListScreen.tsx:181`
**Action:** Navigate to shipment creation
**Steps:**
1. Read the file to understand navigation structure
2. Check if shipment creation screen exists
3. Implement navigation using React Navigation
4. Test navigation manually or with Detox
5. Test with `npm run type-check`

#### Task 3.4: AuditLogViewerScreen CSV Export
**File:** `apps/manager/Screens/AuditLogViewerScreen.tsx:871`
**Action:** Implement CSV export functionality
**Steps:**
1. Read the file to understand current implementation
2. Implement CSV export using expo-file-system or similar
3. Add export button handler
4. Generate CSV from audit log data
5. Test with `npm run type-check`

#### Task 3.5: LiveMapScreen Phone Call
**File:** `apps/manager/Screens/LiveMapScreen.tsx:269`
**Action:** Implement phone call using expo-linking
**Steps:**
1. Read the file to understand current implementation
2. Import Linking from expo: `import * as Linking from 'expo-linking'`
3. Implement phone call: `Linking.openURL(\`tel:${phoneNumber}\`)`
4. Test with `npm run type-check`

#### Task 3.6: LiveMapScreen Chat Navigation
**File:** `apps/manager/Screens/LiveMapScreen.tsx:275`
**Action:** Navigate to chat screen
**Steps:**
1. Read the file to understand navigation structure
2. Check if chat screen exists
3. Implement navigation using React Navigation
4. Test navigation manually or with Detox
5. Test with `npm run type-check`

#### Task 3.7: ExceptionCenterScreen Status Update
**File:** `apps/manager/Screens/ExceptionCenterScreen.tsx:746`
**Action:** Connect status update mutation
**Steps:**
1. Read the file to understand current implementation
2. Check if Convex mutation exists for exception status
3. Import mutation: `import { api } from '@/convex/_generated/api'`
4. Call mutation with proper parameters
5. Test with `npm run type-check`

#### Task 3.8: ExceptionCenterScreen Driver Communication
**File:** `apps/manager/Screens/ExceptionCenterScreen.tsx:755`
**Action:** Implement driver communication
**Steps:**
1. Read the file to understand current implementation
2. Implement phone call or messaging using expo-linking
3. Add communication button handler
4. Test with `npm run type-check`

---

## Execution Strategy

### Parallel Execution Groups

**Group A (Can run in parallel - independent files):**
- Task 1.1-1.9: GPS Module JSDoc (9 functions in 2 files)
- Task 1.10-1.14: Auth Module JSDoc (5 functions in 1 file)
- Task 1.15: Cost Tracking JSDoc (1 function)
- Task 2.1: AuditLogViewerScreen
- Task 2.2: AICommandScreen
- Task 2.3: LiveMapScreen
- Task 2.4: ChecklistScreen
- Task 2.5: SettingsScreen
- Task 2.6: companies/getByUserId
- Task 3.1-3.8: All High Priority TODOs

**Strategy:** Launch multiple agents in parallel to maximize throughput

### Sub-Agent Delegation

All tasks will be delegated to **🚀 FULLSTACK-DEVELOPER** agent with the following system prompt:

```
You are a Senior Full-Stack Developer specializing in TypeScript, Convex backend development, and React Native mobile apps.

Context:
- Working on NEXUS Fleet Management Platform
- Phase 2: JSDoc Documentation & TODO Resolution
- Phase 1 completed with zero violations

Task: [Specific task from orchestration plan]

Requirements:
- Read existing code before making changes
- Follow CLAUDE.md standards (TypeScript strict, no any, explicit types)
- Use existing Convex functions - don't create new ones unless necessary
- Test imports with npm run type-check
- Remove TODO comments after implementing
- Run quality checks after each file: npm run lint, npm run type-check

Output Format:
For each file modified, provide:
// File: path/to/file.ts
// Changes: [Brief description]
// TODOs Resolved: [List]

[Modified code snippet showing JSDoc or implementation]
```

### Verification Steps

After each phase:

1. **TypeScript Check:**
   ```bash
   npm run type-check
   ```
   Should pass with zero errors

2. **ESLint Check:**
   ```bash
   npm run lint
   ```
   Should pass with zero warnings

3. **TODO Scan:**
   ```bash
   grep -r "TODO" apps/ convex/ --include="*.ts" --include="*.tsx"
   ```
   Should show zero in modified files

4. **Test Suite:**
   ```bash
   npm run test:unit
   ```
   Should pass all tests

---

## Brain MCP Sync

### Decisions to Record

After completing this phase, record these decisions in Brain MCP:

1. **JSDoc Template Standard:**
   - TSDoc format with `@param`, `@returns`, `@example`
   - `@throws` for error-throwing functions
   - Algorithm complexity documented for performance-critical functions
   - Edge cases documented in examples

2. **Convex Import Pattern:**
   - Standard: `import { api } from '@/convex/_generated/api'`
   - Use `useQuery()` for queries
   - Use `useMutation()` for mutations
   - Use `useAction()` for actions

3. **Navigation Pattern:**
   - React Navigation v7 with TypeScript strict types
   - `navigation.navigate('ScreenName')` for navigation
   - `navigation.navigate('ScreenName', { params })` for params

4. **External Integration Pattern:**
   - expo-linking for phone calls: `Linking.openURL(\`tel:${phoneNumber}\`)`
   - expo-file-system for CSV export

### Lessons Learned

- Read existing code before modifying to understand patterns
- Test imports immediately after adding Convex calls
- Use existing Convex functions, don't create new ones unless necessary
- Run quality checks after each file change

---

## Quality Criteria

### For JSDoc Documentation:
- All JSDoc passes `npm run lint` with no warnings
- All JSDoc includes `@param`, `@returns`, `@example`
- Functions with errors include `@throws`
- Performance-critical functions document complexity
- All JSDoc follows TSDoc standard

### For TODO Resolution:
- All TODO comments removed after implementation
- All Convex functions properly imported
- All TypeScript types are explicit (no inference where unclear)
- Convex functions are properly imported and called
- Navigation uses React Navigation correctly
- Code passes `npm run type-check` with zero errors
- Code passes `npm run quality` with zero violations

---

## Success Metrics

### Phase 2 Completion Summary:
- **Files Modified:** ~20 files
- **JSDoc Added:** 15 functions
- **TODOs Resolved:** 14 (6 Critical + 8 High)
- **TypeScript Errors:** 0
- **ESLint Warnings:** 0
- **Test Coverage:** Maintained or improved

---

## Next Steps

**IMMEDIATE:** Start parallel execution of all tasks using FULLSTACK-DEVELOPER agents

**UPON COMPLETION:** Run full quality check suite and generate completion report

**FOLLOW-UP:** Address Normal and Low priority TODOs in next epic

---

**Orchestrator:** Master Orchestrator (ULTRATHINK Mode)
**Last Updated:** 2026-01-19T04:00:00Z
**Status:** READY FOR EXECUTION
