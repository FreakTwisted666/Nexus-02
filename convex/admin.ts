/**
 * NEXUS Admin Module
 *
 * Administrative functions for managing AI configuration, audit logs,
 * cost/usage metrics, rate limiting, and API keys. These functions are
 * designed for the Settings screen and require admin privileges where noted.
 *
 * @module convex/admin
 *
 * @deprecated Import from convex/admin/* instead. This file now re-exports
 *   from the modular structure for backward compatibility.
 */

// Re-export company management
export {
  getAIConfig,
  updateAIConfig,
  updateAPIKey,
  rotateAPIKey,
  removeAPIKey,
  validateAPIKey,
} from './admin/companies';

// Re-export user management
export {
  getAuditLogs,
  getAuditLogStats,
} from './admin/users';

// Re-export analytics
export {
  getUsageMetrics,
  compareCosts,
} from './admin/analytics';

// Re-export rate limiting
export {
  checkRateLimit,
  getRateLimitHistory,
} from './admin/rateLimit';
