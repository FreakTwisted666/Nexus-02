---
paths:
  - "convex/auth/**/*.ts"
  - "convex/lib/auth.ts"
  - "**/auth/**/*.tsx"
  - "**/auth/**/*.ts"
---

# NEXUS Security & Authentication

## Clerk Integration

All apps use Clerk for authentication with JWT tokens.

### Mobile Apps (Clerk Expo)

```typescript
import { useAuth } from '@clerk/clerk-expo';

export function useConvexAuth() {
  const { getToken } = useAuth();
  const client = new ConvexHttpClient(CONVEX_URL, {
    auth: async () => {
      const token = await getToken({ template: "convex" });
      return token ?? undefined;
    },
  });
  return client;
}
```

## Role-Based Access Control (RBAC)

### Roles

| Role | Permissions |
|------|-------------|
| **manager** | Full read/write access to company operational data, can trigger AI mutations |
| **admin** | Same as manager plus system configuration |
| **driver** | Can only access own data, write GPS logs and POD updates |

### Role Enforcement

```typescript
// convex/lib/auth.ts
export async function requireRole(ctx: ActionCtx, allowedRoles: string[]) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Unauthorized");

  const user = await ctx.runQuery("users:get", { userId: identity.subject });
  if (!allowedRoles.includes(user.role)) {
    throw new Error(`Forbidden: Requires one of [${allowedRoles.join(', ')}]`);
  }
  return user;
}
```

## Data Access Patterns

### Multi-Tenancy (Required)
- **All Convex functions must filter by `companyId`**
- **Drivers can only read/write their own data** (filtered by `userId`)
- **Managers have full access to their company's data**

```typescript
export default query(async (ctx, args) => {
  const identity = await ctx.auth.getUserIdentity();
  const company = await ctx.runQuery("companies:getByUser", { userId: identity.subject });
  return await ctx.runQuery("shipments:list", { companyId: company._id });
});
```

## Fraud Detection

### Teleportation Detection
Speed > 200 km/h indicates teleportation fraud:

```typescript
const distance = haversineDistance(prev.lat, prev.lng, curr.lat, curr.lng);
const timeDiff = (curr.timestamp - prev.timestamp) / 1000; // seconds
const speed = (distance / timeDiff) * 3.6; // km/h

if (speed > 200) {
  return { isFraudulent: true, fraudType: 'teleportation', evidence: `Speed: ${speed} km/h` };
}
```

### Client-Side Detection (Driver App)
- **VPN check on app launch** - Blocks route start if detected
- **Mock location check every 30 seconds** during route
- **If fraud detected**: Pause route + alert manager via push notification

## Security Checklist

Before committing code that handles authentication, user input, or sensitive data:

- [ ] No hardcoded secrets (API keys, passwords, tokens)
- [ ] All user inputs validated (Zod schemas)
- [ ] SQL injection prevention (use Convex validators)
- [ ] XSS prevention (sanitize HTML)
- [ ] CSRF protection enabled (Clerk handles this)
- [ ] Authentication/authorization verified
- [ ] Rate limiting on all endpoints
- [ ] Error messages don't leak sensitive data

## Secret Management

### NEVER:
```typescript
// WRONG: Hardcoded secrets
const apiKey = "sk-proj-xxxxx"
```

### ALWAYS:
```typescript
// CORRECT: Environment variables
const apiKey = process.env.OPENAI_API_KEY

if (!apiKey) {
  throw new Error('OPENAI_API_KEY not configured')
}
```

## Security Response Protocol

If security issue found:
1. **STOP immediately**
2. Use **security-reviewer** agent
3. Fix CRITICAL issues before continuing
4. Rotate any exposed secrets
5. Review entire codebase for similar issues

## Environment Variables

Required environment variables (set via Convex dashboard or `.env`):

```bash
# Convex
CONVEX_DEPLOYMENT=prod:nexus-fleet

# Clerk
CLERK_ISSUER_URL=https://clerk.nexus.com
CLERK_WEBHOOK_SECRET=whsec_xxxxx

# AI Services
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXX
OPENAI_API_KEY=sk-xxxxx  # Optional fallback model

# Mapping
OPENROUTE_API_KEY=5b3ce3597851110001cf6248xxxxx

# Firebase
FIREBASE_PROJECT_ID=nexus-fleet-prod

# Feature Flags
ENABLE_AI_AUTO_DISPATCH=true
ENABLE_FRAUD_DETECTION=true
ENABLE_GENKIT_TRACING=true
```
