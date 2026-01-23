# Deployment Documentation

Deployment guides, CI/CD configuration, and monitoring for the NEXUS Fleet Management Platform.

## Quick Links

| Guide | Description |
|-------|-------------|
| [Deployment Guide](guide.md) | Complete deployment setup |
| [CI/CD Setup](cicd-setup.md) | GitHub Actions configuration |
| [CI/CD Diagram](cicd-diagram.md) | Pipeline flow visualization |
| [CI/CD Implementation](cicd-implementation.md) | Implementation notes |
| [Monitoring](monitoring.md) | Observability and alerts |

## Deployment Checklist

Before deploying to production:
- [ ] Run `npm run quality` - lint, format, type-check, tests
- [ ] Run `npx convex deploy --prod` - deploy backend
- [ ] Update environment variables
- [ ] Verify monitoring dashboards
- [ ] Check error tracking (Sentry)

## Environment Variables

Required environment variables for production deployment are documented in the main [Deployment Guide](guide.md).

## See Also

- [System Specification](../SPEC.md) - Complete architecture
- [API Reference](../API_TRACKING.md) - Public API endpoints
