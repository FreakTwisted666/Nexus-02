/**
 * NEXUS - Company Hook
 *
 * Custom hook to fetch and cache the current user's company from Convex.
 * Used by manager screens to scope data queries by company.
 *
 * @module hooks/useCompany
 */

import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAuth } from "@clerk/clerk-expo";

/**
 * Company profile interface returned from the companies table
 */
export interface CompanyProfile {
  _id: string;
  name: string;
  address: string;
  subscriptionTier: string;
  aiConfig: {
    preferredModel: string;
    monthlyBudget: number;
    bringOwnKey: boolean;
    customApiKey?: string;
  };
  createdAt?: number;
}

/**
 * Hook result type
 */
interface UseCompanyResult {
  /** The company profile from the companies table, or null if not loaded */
  company: CompanyProfile | null | undefined;
  /** The company ID (convenience accessor) */
  companyId: string | null;
  /** Whether the profile is currently loading */
  isLoading: boolean;
  /** Any error that occurred while fetching the profile */
  error?: Error;
}

/**
 * Fetches the current user's company from Convex.
 *
 * This hook queries the companies table using the Clerk user ID from the
 * auth session. It returns the company profile including name, address,
 * and subscription tier. The company ID is also provided as a convenience
 * for scoping other queries.
 *
 * @returns Object containing company profile, company ID, loading state, and error
 *
 * @example
 * ```tsx
 * function CompanyWelcome() {
 *   const { company, companyId, isLoading } = useCompany();
 *
 *   if (isLoading) return <LoadingSpinner />;
 *   if (!company) return <SignInPrompt />;
 *
 *   return (
 *     <View>
 *       <Text>Welcome to {company.name}</Text>
 *       <Text>Tier: {company.subscriptionTier}</Text>
 *     </View>
 *   );
 * }
 * ```
 */
export function useCompany(): UseCompanyResult {
  const { userId } = useAuth();

  // Query the companies table for the current user's company
  // This query returns null if the user is not found or not authenticated
  const company = useQuery(
    api.companies.getByUserId,
    userId ? { userId } : "skip"
  ) as CompanyProfile | null | undefined;

  // Determine if we're still loading
  const isLoading = company === undefined && userId !== null;

  // Extract the company ID for convenience
  const companyId = company?._id ?? null;

  return {
    company,
    companyId,
    isLoading,
  };
}

/**
 * Hook to get just the company ID (optimized for simple ID needs)
 *
 * Use this when you only need the company ID for scoping queries,
 * to avoid unnecessary prop drilling of the full company object.
 *
 * @returns Object containing just the company ID and loading state
 *
 * @example
 * ```tsx
 * function MyCustomComponent() {
 *   const { companyId, isLoading } = useCompanyId();
 *
 *   if (isLoading || !companyId) return <LoadingSpinner />;
 *
 *   const shipments = useQuery(api.shipments.listByCompany, { companyId });
 *   // ...
 * }
 * ```
 */
export function useCompanyId(): {
  companyId: string | null;
  isLoading: boolean;
} {
  const { companyId, isLoading } = useCompany();
  return { companyId, isLoading };
}
