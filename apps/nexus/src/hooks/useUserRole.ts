/**
 * NEXUS - User Role Hook
 *
 * Custom hook to fetch and cache the current user's role from Convex.
 * Used by AppNavigator to determine which navigation stack to render.
 *
 * @module hooks/useUserRole
 */

import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAuth } from "@clerk/clerk-expo";

/**
 * User roles in the NEXUS platform
 */
export type UserRole = "admin" | "manager" | "driver";

/**
 * User profile interface returned from the users table
 */
export interface UserProfile {
  _id: string;
  clerkUserId: string;
  name?: string;
  email?: string;
  role: UserRole;
  companyId: string;
  createdAt: number;
}

/**
 * Hook result type
 */
interface UseUserRoleResult {
  /** The user's profile from the users table, or null if not loaded */
  userProfile: UserProfile | null | undefined;
  /** The user's role, or null if not determined yet */
  role: UserRole | null;
  /** Whether the profile is currently loading */
  isLoading: boolean;
  /** Any error that occurred while fetching the profile */
  error?: Error;
}

/**
 * Fetches the current user's role from Convex.
 *
 * This hook queries the users table using the Clerk user ID from the
 * auth session. It returns the user's profile including their role,
 * which determines which navigation stack (Manager or Driver) to display.
 *
 * @returns Object containing user profile, role, loading state, and error
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { userProfile, role, isLoading } = useUserRole();
 *
 *   if (isLoading) return <LoadingSpinner />;
 *   if (!userProfile) return <SignInPrompt />;
 *
 *   return <WelcomeMessage role={role} />;
 * }
 * ```
 */
export function useUserRole(): UseUserRoleResult {
  const { userId } = useAuth();

  // Query the users table for the current user's profile
  // This query returns null if the user is not found or not authenticated
  const userProfile = useQuery(
    api.users.getProfile,
    userId ? { userId } : "skip"
  ) as UserProfile | null | undefined;

  // Determine if we're still loading
  const isLoading = userProfile === undefined && userId !== null;

  // Extract the role from the profile
  const role = userProfile?.role ?? null;

  return {
    userProfile,
    role,
    isLoading,
  };
}
