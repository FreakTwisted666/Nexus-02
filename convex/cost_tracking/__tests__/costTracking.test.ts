/**
 * NEXUS AI Cost Tracking - Test Suite
 *
 * Comprehensive tests for cost tracking, rate limiting, and budget enforcement.
 *
 * @module convex/cost_tracking/__tests__
 */

import { describe, it, expect, beforeEach, vi } from "vitest";

import {
  getModelPricing,
  getRateLimitForTier,
  MODEL_PRICING,
  RATE_LIMIT_TIERS,
  BUDGET_ALERT_THRESHOLDS,
} from "../pricing";
import {
  calculateAICost,
  validateTokenCounts,
  estimateMaxCost,
  formatCost,
  createTokenUsage,
  getMonthlyPeriod,
  getDailyPeriod,
} from "../utils";

describe("Cost Tracking - Utils", () => {
  describe("calculateAICost", () => {
    it("should calculate cost for gemini-2.0-flash correctly", () => {
      const cost = calculateAICost("gemini-2.0-flash", 1000, 500);

      expect(cost.inputCost).toBe(0.000075); // 1000 / 1M * $0.075
      expect(cost.outputCost).toBe(0.000150); // 500 / 1M * $0.30
      expect(cost.totalCost).toBe(0.000225);
      expect(cost.currency).toBe("USD");
    });

    it("should calculate cost for gemini-1.5-pro correctly", () => {
      const cost = calculateAICost("gemini-1.5-pro", 1000, 500);

      expect(cost.inputCost).toBe(0.00125); // 1000 / 1M * $1.25
      expect(cost.outputCost).toBe(0.00250); // 500 / 1M * $5.00
      expect(cost.totalCost).toBe(0.00375);
    });

    it("should handle zero tokens", () => {
      const cost = calculateAICost("gemini-2.0-flash", 0, 0);
      expect(cost.totalCost).toBe(0);
    });

    it("should format costs with proper precision", () => {
      const cost = calculateAICost("gemini-2.0-flash", 1234, 5678);
      expect(cost.inputCost).toBeGreaterThan(0);
      expect(cost.outputCost).toBeGreaterThan(0);
      expect(cost.totalCost).toBeLessThan(0.01); // Should still be small
    });
  });

  describe("validateTokenCounts", () => {
    it("should accept valid token counts", () => {
      expect(() => validateTokenCounts(1000, 500)).not.toThrow();
    });

    it("should reject negative input tokens", () => {
      expect(() => validateTokenCounts(-100, 500)).toThrow("Token counts cannot be negative");
    });

    it("should reject negative output tokens", () => {
      expect(() => validateTokenCounts(1000, -500)).toThrow("Token counts cannot be negative");
    });

    it("should reject both tokens being zero", () => {
      expect(() => validateTokenCounts(0, 0)).toThrow("At least one token count must be greater than zero");
    });

    it("should reject excessive token counts", () => {
      expect(() => validateTokenCounts(2_000_000, 0)).toThrow("exceeds maximum allowed");
    });
  });

  describe("estimateMaxCost", () => {
    it("should estimate cost for autoDispatchFlow", () => {
      const estimate = estimateMaxCost("autoDispatchFlow", "gemini-2.0-flash");
      expect(estimate).toBeGreaterThan(0);
      expect(estimate).toBeLessThan(0.01); // Should be reasonable
    });

    it("should estimate cost for fraudDetectionFlow", () => {
      const estimate = estimateMaxCost("fraudDetectionFlow", "gemini-2.0-flash");
      expect(estimate).toBeGreaterThan(0);
    });

    it("should handle unknown flow types", () => {
      const estimate = estimateMaxCost("unknownFlow", "gemini-2.0-flash");
      expect(estimate).toBeGreaterThan(0);
    });
  });

  describe("formatCost", () => {
    it("should format cost with default decimals", () => {
      expect(formatCost(0.000225)).toBe("$0.000225");
    });

    it("should format cost with custom decimals", () => {
      expect(formatCost(1.5, 2)).toBe("$1.50");
      expect(formatCost(1.5, 4)).toBe("$1.5000");
    });

    it("should handle zero cost", () => {
      expect(formatCost(0)).toBe("$0.000000");
    });

    it("should handle large costs", () => {
      expect(formatCost(123.456789, 2)).toBe("$123.46");
    });
  });

  describe("createTokenUsage", () => {
    it("should create token usage object", () => {
      const usage = createTokenUsage(1000, 500);
      expect(usage.input).toBe(1000);
      expect(usage.output).toBe(500);
      expect(usage.total).toBe(1500);
    });
  });

  describe("getMonthlyPeriod", () => {
    it("should return correct month start and end", () => {
      const now = new Date("2025-01-15T12:00:00Z").getTime();
      const period = getMonthlyPeriod(now);

      const startDate = new Date(period.start);
      const endDate = new Date(period.end);

      expect(startDate.getFullYear()).toBe(2025);
      expect(startDate.getMonth()).toBe(0); // January
      expect(startDate.getDate()).toBe(1);

      expect(endDate.getFullYear()).toBe(2025);
      expect(endDate.getMonth()).toBe(0); // January
      expect(endDate.getDate()).toBe(31);
    });
  });

  describe("getDailyPeriod", () => {
    it("should return correct day start and end", () => {
      const now = new Date("2025-01-15T12:00:00Z").getTime();
      const period = getDailyPeriod(now);

      const startDate = new Date(period.start);
      const endDate = new Date(period.end);

      expect(startDate.getFullYear()).toBe(2025);
      expect(startDate.getMonth()).toBe(0);
      expect(startDate.getDate()).toBe(15);
      expect(startDate.getHours()).toBe(0);

      expect(endDate.getFullYear()).toBe(2025);
      expect(endDate.getMonth()).toBe(0);
      expect(endDate.getDate()).toBe(15);
      expect(endDate.getHours()).toBe(23);
    });
  });
});

describe("Cost Tracking - Pricing", () => {
  describe("MODEL_PRICING", () => {
    it("should have pricing for gemini-2.0-flash", () => {
      expect(MODEL_PRICING["gemini-2.0-flash"]).toBeDefined();
      expect(MODEL_PRICING["gemini-2.0-flash"].inputCostPerMillion).toBe(0.075);
      expect(MODEL_PRICING["gemini-2.0-flash"].outputCostPerMillion).toBe(0.30);
    });

    it("should have pricing for gemini-1.5-pro", () => {
      expect(MODEL_PRICING["gemini-1.5-pro"]).toBeDefined();
      expect(MODEL_PRICING["gemini-1.5-pro"].inputCostPerMillion).toBe(1.25);
      expect(MODEL_PRICING["gemini-1.5-pro"].outputCostPerMillion).toBe(5.00);
    });

    it("should have pricing for gemini-1.5-flash", () => {
      expect(MODEL_PRICING["gemini-1.5-flash"]).toBeDefined();
      expect(MODEL_PRICING["gemini-1.5-flash"].inputCostPerMillion).toBe(0.075);
      expect(MODEL_PRICING["gemini-1.5-flash"].outputCostPerMillion).toBe(0.30);
    });
  });

  describe("getModelPricing", () => {
    it("should return pricing for valid model", () => {
      const pricing = getModelPricing("gemini-2.0-flash");
      expect(pricing).toBeDefined();
      expect(pricing.inputCostPerMillion).toBe(0.075);
    });

    it("should throw error for invalid model", () => {
      expect(() => getModelPricing("invalid-model")).toThrow("Unsupported model");
    });
  });

  describe("RATE_LIMIT_TIERS", () => {
    it("should have free tier limit of 50", () => {
      expect(RATE_LIMIT_TIERS.free).toBe(50);
    });

    it("should have pro tier limit of 200", () => {
      expect(RATE_LIMIT_TIERS.pro).toBe(200);
    });

    it("should have enterprise tier limit of 1000", () => {
      expect(RATE_LIMIT_TIERS.enterprise).toBe(1000);
    });
  });

  describe("getRateLimitForTier", () => {
    it("should return correct limit for free tier", () => {
      expect(getRateLimitForTier("free")).toBe(50);
    });

    it("should return correct limit for pro tier", () => {
      expect(getRateLimitForTier("pro")).toBe(200);
    });

    it("should return correct limit for enterprise tier", () => {
      expect(getRateLimitForTier("enterprise")).toBe(1000);
    });
  });

  describe("BUDGET_ALERT_THRESHOLDS", () => {
    it("should have warning threshold at 80%", () => {
      expect(BUDGET_ALERT_THRESHOLDS.WARNING).toBe(0.80);
    });

    it("should have critical threshold at 95%", () => {
      expect(BUDGET_ALERT_THRESHOLDS.CRITICAL).toBe(0.95);
    });

    it("should have exceeded threshold at 100%", () => {
      expect(BUDGET_ALERT_THRESHOLDS.EXCEEDED).toBe(1.00);
    });
  });
});

describe("Cost Tracking - Integration", () => {
  describe("Token cost accuracy", () => {
    it("should accurately calculate costs for various token combinations", () => {
      const testCases = [
        { model: "gemini-2.0-flash", input: 1000, output: 500, expected: 0.000225 },
        { model: "gemini-2.0-flash", input: 10000, output: 5000, expected: 0.00225 },
        { model: "gemini-1.5-pro", input: 1000, output: 500, expected: 0.00375 },
        { model: "gemini-1.5-flash", input: 1000, output: 500, expected: 0.000225 },
      ];

      for (const testCase of testCases) {
        const cost = calculateAICost(testCase.model, testCase.input, testCase.output);
        expect(cost.totalCost).toBeCloseTo(testCase.expected, 6);
      }
    });
  });

  describe("Rate limit tiers", () => {
    it("should enforce correct limits for all tiers", () => {
      const tiers = [
        { tier: "free", limit: 50 },
        { tier: "pro", limit: 200 },
        { tier: "enterprise", limit: 1000 },
      ];

      for (const { tier, limit } of tiers) {
        const actualLimit = getRateLimitForTier(tier as any);
        expect(actualLimit).toBe(limit);
      }
    });
  });

  describe("Budget thresholds", () => {
    it("should have correct threshold percentages", () => {
      expect(BUDGET_ALERT_THRESHOLDS.WARNING).toBeLessThan(BUDGET_ALERT_THRESHOLDS.CRITICAL);
      expect(BUDGET_ALERT_THRESHOLDS.CRITICAL).toBeLessThan(BUDGET_ALERT_THRESHOLDS.EXCEEDED);
      expect(BUDGET_ALERT_THRESHOLDS.EXCEEDED).toBe(1.00);
    });
  });
});

describe("Cost Tracking - Edge Cases", () => {
  it("should handle very small token counts", () => {
    const cost = calculateAICost("gemini-2.0-flash", 1, 1);
    expect(cost.totalCost).toBeGreaterThan(0);
    expect(cost.totalCost).toBeLessThan(0.000001);
  });

  it("should handle large token counts", () => {
    const cost = calculateAICost("gemini-2.0-flash", 100000, 50000);
    expect(cost.totalCost).toBeGreaterThan(0);
    expect(cost.totalCost).toBeLessThan(1); // Should still be reasonable
  });

  it("should handle mixed model costs", () => {
    const flashCost = calculateAICost("gemini-2.0-flash", 1000, 1000);
    const proCost = calculateAICost("gemini-1.5-pro", 1000, 1000);

    expect(proCost.totalCost).toBeGreaterThan(flashCost.totalCost);
    expect(proCost.totalCost / flashCost.totalCost).toBeCloseTo(16.67, 1);
  });
});

describe("Cost Tracking - Performance", () => {
  it("should calculate costs efficiently", () => {
    const start = performance.now();

    for (let i = 0; i < 10000; i++) {
      calculateAICost("gemini-2.0-flash", 1000, 500);
    }

    const duration = performance.now() - start;
    expect(duration).toBeLessThan(100); // Should complete 10k calculations in <100ms
  });

  it("should validate token counts efficiently", () => {
    const start = performance.now();

    for (let i = 0; i < 10000; i++) {
      validateTokenCounts(1000, 500);
    }

    const duration = performance.now() - start;
    expect(duration).toBeLessThan(50); // Should complete 10k validations in <50ms
  });
});
