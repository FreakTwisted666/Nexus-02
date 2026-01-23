# NEXUS Deployment Guide

**Last Updated**: 2026-01-21
**Status**: Production Ready ✅

---

## Prerequisites

### Required Accounts & Services

| Service | Purpose | Free Tier |
|---------|---------|-----------|
| **Convex** | Backend database | ✅ Yes |
| **Clerk** | Authentication | ✅ Yes (5,000 users) |
| **Google Cloud** | Gemini API, Firebase | ✅ Yes (with limits) |
| **OpenRouteService** | Mapping/Routing | ✅ Yes (2,500 calls/day) |

---

## Step 1: Environment Configuration

### Create Environment Files

```bash
# AI Module
cd ai
cp .env.example .env

# NEXUS App (Single app for all users)
cd ../apps/nexus
cp .env.example .env
```

### Configure Variables

**`ai/.env`:**
```bash
# Google AI
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXX

# Firebase
FIREBASE_PROJECT_ID=nexus-fleet-prod
FIREBASE_SERVICE_ACCOUNT_KEY=base64_encoded_key

# Convex
CONVEX_DEPLOYMENT_URL=https://nexus-fleet.convex.cloud
CONVEX_ADMIN_KEY=convex_admin_key_here

# OpenRouteService (for mapping)
OPENROUTE_API_KEY=5b3ce3597851110001cf6248xxxxx

# Feature Flags
ENABLE_AI_AUTO_DISPATCH=true
ENABLE_FRAUD_DETECTION=true
ENABLE_GENKIT_TRACING=true
```

**`apps/nexus/.env`:**
```bash
# Convex
CONVEX_DEPLOYMENT_URL=https://nexus-fleet.convex.cloud
CONVEX_DEPLOYMENT_NAME=prod:nexus-fleet

# Clerk
CLERK_PUBLISHABLE_KEY=pk_test_xxxxxxxxxxxxx
CLERK_ISSUER_URL=https://clerk.nexus.com

# Maps
MAPBOX_PUBLIC_TOKEN=your_mapbox_token_here
OPENROUTE_API_KEY=5b3ce3597851110001cf6248xxxxx

# Genkit
GENKIT_DEV_PORT=4000

# GPS Configuration (for driver role)
GPS_UPDATE_INTERVAL_MS=10000
GPS_DISTANCE_FILTER_METERS=5
GPS_IDLE_THRESHOLD_MS=300000
```

---

## Step 2: Deploy Convex Backend

```bash
# From project root
cd C:\Users\Twisted\Desktop\Nexus-02

# Install dependencies
npm install

# Deploy to Convex (creates tables, indexes)
npx convex deploy

# Or deploy to production
npx convex deploy --prod
```

**Verify Deployment:**
- Visit https://dashboard.convex.dev
- Check tables created (10 tables)
- Verify indexes configured

---

## Step 3: Initialize RAG Knowledge Base

```bash
cd ai

# Install AI dependencies
npm install

# Generate embeddings for traffic patterns
npx tsx rag/initTrafficKnowledge.ts
```

**Expected Output:**
```
✅ Generated 15 embeddings
✅ Inserted into knowledge_docs table
✅ Cost: ~$0.01
```

---

## Step 4: Start Genkit DevUI (Optional - for testing)

```bash
cd ai

# Start Genkit UI
npm run genkit:dev

# Access at http://localhost:4000
```

**Test Flows:**
1. Open http://localhost:4000
2. Test `autoDispatchFlow`
3. Test `fraudDetectionFlow`
4. Test `managerAssistantFlow`

---

## Step 5: Deploy Mobile App

**NEXUS is now a single mobile application** with role-based UI. The same app serves both managers and drivers, displaying different screens based on the user's role in the Convex `users` table.

```bash
cd apps/nexus

# Install dependencies
npm install

# Run development server
npm start

# Or build for production (single app for all users)
eas build --platform all --profile production
```

---

## Step 6: Configure Firebase Monitoring

### 1. Create Firebase Project

1. Visit https://console.firebase.google.com
2. Create project: `nexus-fleet-prod`
3. Enable Cloud Functions
4. Enable Performance Monitoring
5. Copy Project ID to `ai/.env`

### 2. Generate Service Account Key

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Generate service account key
firebase projects:iamkeys create --project nexus-fleet-prod

# Encode to base64 and add to ai/.env
cat firebase-service-account.json | base64 -w 0
```

---

## Step 7: Configure Clerk Authentication

### 1. Create Clerk Application

1. Visit https://dashboard.clerk.com
2. Create application: "NEXUS Fleet Manager"
3. Enable JWT Templates
4. Create JWT Template: "convex"

### 2. Configure Clerk Convex Integration

```typescript
// In Clerk Dashboard, add JWT Template:
{
  "name": "convex",
  "claims": {
    "https://convex.dev/custom": {
      "role": "{{user.public_metadata.role}}"
    }
  }
}
```

### 3. Update Keys in Mobile App

Copy keys from Clerk Dashboard to:
- `apps/nexus/.env`

---

## Step 8: Test Core Workflows

### Test 1: Manager/Admin Flow

```bash
# Start NEXUS App
cd apps/nexus && npm start

# Test Checklist (admin/manager role):
□ Login with Clerk (user role: admin or manager)
□ View Dashboard KPIs
□ View Live Map (add mock drivers)
□ Test AI Command Center
□ Review Settings screen
□ Manage Shipments
```

### Test 2: Driver Flow

```bash
# Start NEXUS App (same app)
cd apps/nexus && npm start

# Test Checklist (driver role):
□ Login with Clerk (user role: driver)
□ Start Route (navigation)
□ Test GPS tracking
□ Capture POD (photo + signature)
□ Test fraud detection
```

### Test 3: AI Flows

```bash
# Test via Genkit UI at http://localhost:4000

□ autoDispatchFlow
  - Input: companyId, timeWindow
  - Expected: 3 driver recommendations

□ fraudDetectionFlow
  - Input: driverId, timeRange
  - Expected: Fraud analysis with confidence

□ managerAssistantFlow
  - Input: question
  - Expected: Streaming response
```

---

## Step 9: Production Deployment

### Deploy Convex to Production

```bash
npx convex deploy --prod
```

### Build Mobile App for Production

**Note:** NEXUS is now a single mobile application. One build serves both managers and drivers via role-based UI.

```bash
cd apps/nexus

# Build for iOS
eas build --platform ios --profile production

# Build for Android
eas build --platform android --profile production
```

### Submit to App Stores

1. **iOS App Store**
   - Upload IPA from EAS build
   - Configure app listing
   - Submit for review

2. **Android Play Store**
   - Upload AAB from EAS build
   - Configure store listing
   - Submit for review

---

## Step 10: Post-Deployment Monitoring

### Firebase Console

1. **Performance Monitoring**
   - Monitor flow latencies
   - Track token usage
   - Check error rates

2. **Crashlytics**
   - Monitor mobile app crashes
   - Set up alerts

### Convex Dashboard

1. **Function Logs**
   - Monitor query/mutation performance
   - Check for errors

2. **Database**
   - Monitor document counts
   - Check index usage

### AI Cost Monitoring

Use the Settings screen in Manager App:
- Daily token usage
- Monthly cost tracking
- Rate limit status

---

## Troubleshooting

### Issue: Convex deployment fails

**Solution:**
```bash
# Check Convex CLI version
npx convex --version

# Update if needed
npm install -D convex@latest

# Re-authenticate
npx convex login
```

### Issue: Genkit UI won't start

**Solution:**
```bash
# Check if port 4000 is in use
netstat -ano | findstr :4000

# Kill process if needed
taskkill /PID <pid> /F

# Or use different port
GENKIT_PORT=4001 npm run genkit:dev
```

### Issue: Mobile app can't connect to Convex

**Solution:**
1. Verify `CONVEX_DEPLOYMENT_URL` in .env
2. Check network connectivity
3. Verify Convex deployment is running
4. Check CORS settings

### Issue: GPS not working on simulator

**Solution:**
- GPS doesn't work reliably on iOS simulator
- Use physical device for GPS testing
- For Android emulator, use location mocking

---

## Rollback Procedures

### Rollback Convex Deployment

```bash
# View deployment history
npx convex deploy history

# Rollback to previous version
npx convex deploy --rollback <version>
```

### Rollback Mobile Apps

```bash
# Use EAS to revert to previous build
eas build --platform ios --profile production --previous-build
eas build --platform android --profile production --previous-build
```

---

## Support & Resources

### Documentation
- `ORCHESTRATION_COMPLETE.md` - Full implementation overview
- `CLAUDE.md` - Project architecture
- `convex/SPEC.md` - Backend specification
- `apps/nexus/` - Unified mobile app (single app, role-based UI)
- `apps/manager/` - Legacy directory (retained for reference)
- `apps/driver/` - Legacy directory (retained for reference)

### External Resources
- [Convex Docs](https://docs.convex.dev)
- [Clerk Docs](https://clerk.com/docs)
- [Genkit Docs](https://firebase.google.com/docs/genkit)
- [Expo Docs](https://docs.expo.dev)

---

**Deployment Status**: ✅ Ready
**Last Updated**: 2026-01-21
**Version**: 2.0.0 (Single App Architecture)
