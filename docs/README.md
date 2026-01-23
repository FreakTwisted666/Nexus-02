# NEXUS Documentation

Complete documentation for the NEXUS Fleet Management Platform.

## Core Documentation

| Document | Description |
|----------|-------------|
| [System Specification](SPEC.md) | Complete system architecture and implementation guide |
| [Product Requirements](PRD.md) | Product requirements and success metrics |
| [Public Tracking API](API_TRACKING.md) | Customer-facing tracking endpoints |
| [Convex API](CONVEX_API.md) | Backend API reference |
| [Coding Standards](standards.md) | Type safety, testing, and documentation rules |

## By Category

### Testing
[Testing Guide](testing/README.md) - Unit, integration, and E2E testing

### Deployment
[Deployment Guide](deployment/README.md) - CI/CD, infrastructure, monitoring

### Integrations
[Integration Guides](integration/README.md) - Third-party service documentation

### Agents
[Agent Documentation](agents/README.md) - AI agent profiles and decision trees

### Archive
[Reports Archive](reports/) - Historical completion reports and session logs

## Quick Reference

### Essential Commands

```bash
# Development
npx convex dev                    # Start Convex backend
cd apps/nexus && npm start        # Start mobile app

# Quality
npm run quality                   # Lint + format + type-check + tests
npm run lint:fix                  # Auto-fix ESLint issues
npm run test:coverage             # Generate coverage reports

# Deployment
npx convex deploy --prod          # Deploy backend to production
```

### Key Technologies

| Component | Technology |
|-----------|------------|
| Backend | Convex (TypeScript) |
| AI Orchestration | Google Genkit + Gemini 2.0 Flash |
| Mobile App | Expo React Native ~54.0 |
| Styling | NativeWind 4.x (Tailwind) |
| Navigation | React Navigation 7.x |
| Authentication | Clerk Expo |
| Mapping | OpenRouteService |

### Project Structure

```
nexus-02/
├── ai/             # Genkit flows, tools, and prompts
├── apps/
│   └── nexus/      # Unified mobile app (role-based UI)
├── convex/         # Backend: schema, queries, mutations
├── docs/           # Project documentation
└── shared/         # Shared utilities and types
```

---

## Related Documentation

- [Main README](../README.md) - Project overview
- [Agent Guide](../AGENTS.md) - Using AI agents
- [CLAUDE.md](../CLAUDE.md) - Quick reference for Claude Code
