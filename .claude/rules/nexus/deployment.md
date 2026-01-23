---
paths:
  - ".github/**/*"
  - "eas.json"
  - "convex/schema.ts"
---

# NEXUS Deployment

## Production Deployment

### Convex Backend
```bash
# Deploy to production
npx convex deploy --prod

# Deploy to development
npx convex deploy
```

### Mobile App (EAS)
```bash
cd apps/nexus

# Build for all platforms (production profile)
eas build --platform all --profile production

# Build for iOS only
eas build --platform ios --profile production

# Build for Android only
eas build --platform android --profile production
```

## Deployment Checklist

Before deploying to production:

### Backend (Convex)
- [ ] All Convex functions deployed without errors
- [ ] Genkit flows tested in Developer UI
- [ ] Environment variables configured in production
- [ ] Schema migrations applied successfully
- [ ] indexes created

### AI (Genkit)
- [ ] All flows tested in Genkit Dev UI
- [ ] Firebase project initialized
- [ ] Telemetry enabled
- [ ] Cost tracking verified

### Mobile App
- [ ] All tests passing (unit + E2E)
- [ ] Build succeeds for target platforms
- [ ] Environment variables configured
- [ ] Clerk authentication configured for production
- [ ] API endpoints point to production Convex deployment

### Configuration
- [ ] `CONVEX_DEPLOYMENT=prod:nexus-fleet`
- [ ] `CLERK_ISSUER_URL` set to production
- [ ] `GEMINI_API_KEY` configured
- [ ] `OPENROUTE_API_KEY` configured
- [ ] `FIREBASE_PROJECT_ID=nexus-fleet-prod`
- [ ] Feature flags set appropriately

## Environment Variables

Production environment variables (set via Convex dashboard):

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

## Build Profiles

### Production
- Optimized builds
- Proguard/R8 minification (Android)
- Release signing (iOS/Android)
- Production API endpoints

### Development
- Faster builds
- Debug symbols
- Development API endpoints
- Hot reload enabled

## Deployment Automation

### GitHub Actions
```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy-convex:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Convex
        run: npx convex deploy --prod
```

## Monitoring

### Firebase Console
- View Genkit trace data
- Monitor AI workflow performance
- Track token usage and costs

### Convex Dashboard
- Monitor function execution
- View database metrics
- Check error logs

## Rollback Procedure

### Convex
```bash
# View deployment history
npx convex deploy history

# Rollback to previous deployment
npx convex deploy --rollback <deployment-id>
```

### Mobile App
- EAS maintains build history
- Can promote previous build as release

## Post-Deployment Verification

1. **Smoke Tests**
   - Run critical user flows
   - Verify authentication works
   - Check AI workflows execute

2. **Monitoring**
   - Check error rates
   - Verify latency is acceptable
   - Monitor AI costs

3. **User Feedback**
   - Monitor crash reports
   - Check app store reviews
   - Review support tickets
