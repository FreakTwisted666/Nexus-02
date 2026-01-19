/**
 * AI Monitoring & Observability
 *
 * This directory contains cost tracking, telemetry, and quality monitoring
 * for all AI workflows in the NEXUS platform.
 *
 * Components:
 *
 * 1. Cost Tracking (costTracking.ts)
 *    - Token usage per flow/model
 *    - Cost calculation by API pricing
 *    - Budget alerts and throttling
 *    - Per-company cost breakdown
 *    - Flow execution wrapper for Genkit integration
 *
 * 2. OpenTelemetry Setup (telemetry.ts)
 *    - Trace initialization for Genkit
 *    - Span attribution for debugging
 *    - Firebase Console integration
 *    - Custom metrics export
 *
 * 3. Quality Metrics (qualityMetrics.ts)
 *    - Response latency tracking
 *    - Confidence score distribution
 *    - Error rate monitoring
 *    - A/B test result analysis
 *
 * 4. Alerting (alerts.ts)
 *    - Budget threshold notifications
 *    - Anomaly detection (spikes in errors)
 *    - Model fallback triggers
 *    - Performance degradation alerts
 *
 * Usage Example:
 * ```typescript
 * import { executeWithCostTracking } from './costTracking';
 *
 * // In a Genkit flow
 * const result = await executeWithCostTracking(
 *   flowContext,
 *   {
 *     companyId: 'comp_abc123',
 *     flowName: 'autoDispatchFlow',
 *     model: 'gemini-2.0-flash',
 *     triggeredBy: 'user_123',
 *     enableBudgetCheck: true,
 *   },
 *   async () => {
 *     // Flow logic here
 *     return { output: result, inputTokens: 1000, outputTokens: 500 };
 *   }
 * );
 *
 * console.log(result.costTracking.costBreakdown.totalCost);
 * console.log(result.costTracking.budgetStatus.percentageUsed);
 * ```
 */

// Export cost tracking module
export * from './costTracking';
