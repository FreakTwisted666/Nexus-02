/**
 * NEXUS Fleet Management Platform
 *
 * Test Fixtures: Companies
 *
 * Pre-defined test companies with various subscription tiers and AI configurations
 * for testing multi-tenancy, AI features, and budget enforcement.
 *
 * @module convex/__tests__/fixtures/companies
 */

import type { Doc, Id } from '../../_generated/dataModel';

/**
 * Test Company 1 - Pro Tier
 *
 * Subscription: pro
 * Fleet Size: Medium (10-20 drivers)
 * AI Budget: 100 USD/month
 * Bring Own Key: false (uses platform Gemini key)
 */
export const testCompany1: Doc<'companies'> = {
  _id: 'comp_test_fleet_001' as Id<'companies'>,
  name: 'Manila Logistics Express',
  address: '123 Port Area, Manila, Philippines 1000',
  subscriptionTier: 'pro',
  aiConfig: {
    preferredModel: 'gemini-2.0-flash',
    monthlyBudget: 100,
    bringOwnKey: false,
    customApiKey: undefined,
  },
  createdAt: Date.now() - 365 * 24 * 60 * 60 * 1000, // 1 year ago
  updatedAt: Date.now() - 1 * 24 * 60 * 60 * 1000, // 1 day ago
};

/**
 * Test Company 2 - Enterprise Tier
 *
 * Subscription: enterprise
 * Fleet Size: Large (50+ drivers)
 * AI Budget: 500 USD/month
 * Bring Own Key: true (uses custom OpenAI key)
 */
export const testCompany2: Doc<'companies'> = {
  _id: 'comp_test_fleet_002' as Id<'companies'>,
  name: 'Cebu Cargo Masters',
  address: '456 North Reclamation Area, Cebu City, Philippines 6000',
  subscriptionTier: 'enterprise',
  aiConfig: {
    preferredModel: 'gpt-4o',
    monthlyBudget: 500,
    bringOwnKey: true,
    customApiKey: 'sk-test-custom-key-1234567890abcdef',
  },
  createdAt: Date.now() - 730 * 24 * 60 * 60 * 1000, // 2 years ago
  updatedAt: Date.now() - 12 * 60 * 60 * 1000, // 12 hours ago
};

/**
 * Test Company 3 - Free Tier
 *
 * Subscription: free
 * Fleet Size: Small (1-5 drivers)
 * AI Budget: 10 USD/month
 * Bring Own Key: false
 */
export const testCompany3: Doc<'companies'> = {
  _id: 'comp_test_fleet_003' as Id<'companies'>,
  name: 'Davao Quick Delivery',
  address: '789 Lanang, Davao City, Philippines 8000',
  subscriptionTier: 'free',
  aiConfig: {
    preferredModel: 'gemini-2.0-flash',
    monthlyBudget: 10,
    bringOwnKey: false,
    customApiKey: undefined,
  },
  createdAt: Date.now() - 60 * 24 * 60 * 60 * 1000, // 60 days ago
  updatedAt: Date.now() - 3 * 24 * 60 * 60 * 1000, // 3 days ago
};

/**
 * All test companies array
 */
export const allTestCompanies = [testCompany1, testCompany2, testCompany3];

/**
 * Companies by subscription tier
 */
export const testCompaniesByTier = {
  free: [testCompany3],
  pro: [testCompany1],
  enterprise: [testCompany2],
};

/**
 * Companies that bring their own API key
 */
export const companiesWithOwnKey = [testCompany2];

/**
 * Companies using platform AI keys
 */
export const companiesUsingPlatformKey = [testCompany1, testCompany3];

/**
 * Get company by ID
 * @param companyId - The company ID to find
 */
export function getTestCompanyById(companyId: string): Doc<'companies'> | undefined {
  return allTestCompanies.find((company) => company._id === companyId);
}

/**
 * Get companies by subscription tier
 * @param tier - The subscription tier to filter by
 */
export function getTestCompaniesByTier(tier: string): Doc<'companies'>[] {
  return allTestCompanies.filter((company) => company.subscriptionTier === tier);
}

/**
 * Get companies with monthly budget >= specified amount
 * @param minBudget - Minimum monthly budget in USD
 */
export function getTestCompaniesWithMinBudget(minBudget: number): Doc<'companies'>[] {
  return allTestCompanies.filter((company) => company.aiConfig.monthlyBudget >= minBudget);
}

/**
 * Calculate AI budget for all companies
 */
export const totalAIBudget = allTestCompanies.reduce(
  (sum, company) => sum + company.aiConfig.monthlyBudget,
  0
);

/**
 * Companies sorted by AI budget (descending)
 */
export const testCompaniesByBudgetDesc = [...allTestCompanies].sort(
  (a, b) => b.aiConfig.monthlyBudget - a.aiConfig.monthlyBudget
);
