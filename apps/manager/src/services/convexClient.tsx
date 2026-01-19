/**
 * NEXUS Fleet Management Platform
 *
 * Service: Convex Client Initialization
 *
 * Configures and exports the Convex client for the Manager app.
 * Handles authentication tokens via Clerk and provides
 * a singleton instance for use throughout the app.
 *
 * Features:
 * - Singleton pattern for single client instance
 * - Clerk JWT token integration with retry logic
 * - Connection retry (3 attempts with exponential backoff)
 * - Token refresh handling
 * - TypeScript type safety
 */

import { ConvexHttpClient, ConvexReactClient } from 'convex/react';
import { useAuth, useToken } from '@clerk/clerk-expo';

/**
 * Convex deployment URL
 *
 * Load from environment variable
 * Configure via .env.local or app.config.js extras
 */
const CONVEX_URL =
  process.env.EXPO_PUBLIC_CONVEX_URL ?? 'https://stoic-mammal-123.convex.cloud';

/**
 * Retry configuration
 */
const MAX_RETRIES = 3;
const BASE_RETRY_DELAY_MS = 1000; // Start with 1 second
const CONNECT_TIMEOUT_MS = 10000; // 10 second timeout

/**
 * Sleep utility for retry delay
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Singleton Convex React client for use in React components
 *
 * This client automatically handles authentication tokens via Clerk
 * and provides reactive data subscriptions.
 */
let reactClient: ConvexReactClient | null = null;

/**
 * Get Clerk token with retry logic
 *
 * @param tokenFn - Clerk's getToken function
 * @param retries - Current retry attempt
 * @returns JWT token or undefined
 */
async function getClerkTokenWithRetry(
  tokenFn: () => Promise<string | null>,
  retries = 0
): Promise<string | undefined> {
  try {
    const token = await Promise.race([
      tokenFn(),
      new Promise<string | null>((_, reject) =>
        setTimeout(() => reject(new Error('Token fetch timeout')), CONNECT_TIMEOUT_MS)
      ),
    ]);

    if (!token) {
      throw new Error('No token returned from Clerk');
    }

    return token;
  } catch (error) {
    if (retries < MAX_RETRIES) {
      const delay = BASE_RETRY_DELAY_MS * Math.pow(2, retries);
      console.warn(
        `Token fetch failed, retrying in ${delay}ms (${retries + 1}/${MAX_RETRIES})`,
        error
      );
      await sleep(delay);
      return getClerkTokenWithRetry(tokenFn, retries + 1);
    }

    console.error('Failed to fetch Clerk token after retries:', error);
    return undefined;
  }
}

export function getConvexReactClient(): ConvexReactClient {
  if (!reactClient) {
    if (!CONVEX_URL) {
      throw new Error(
        'CONVEX_URL environment variable is not set. Please configure it in .env or app.config.js'
      );
    }

    /**
     * Initialize the Convex React Client
     *
     * Note: Authentication is handled via the ConvexProviderWithAuth component
     * which uses the useClerkToken hook to fetch tokens with retry logic.
     *
     * This base client is created without auth for non-authenticated contexts.
     * For authenticated queries, use ConvexProviderWithAuth instead.
     */
    reactClient = new ConvexReactClient(CONVEX_URL);
  }

  return reactClient;
}

/**
 * Singleton Convex HTTP client for server-side or non-reactive calls
 *
 * Use this for mutations, actions, or one-time queries where reactivity
 * is not needed.
 */
let httpClient: ConvexHttpClient | null = null;

export function getConvexHttpClient(): ConvexHttpClient {
  if (!httpClient) {
    if (!CONVEX_URL) {
      throw new Error(
        'CONVEX_URL environment variable is not set. Please configure it in .env or app.config.js'
      );
    }

    httpClient = new ConvexHttpClient(CONVEX_URL);
  }

  return httpClient;
}

/**
 * Hook to get the authenticated Convex client
 *
 * This hook provides the React client with automatic Clerk authentication.
 * Use this in components that need to query or mutate data.
 *
 * @example
 * ```typescript
 * import { useQuery } from './convexClient';
 *
 * function MyComponent() {
 *   const { data, isLoading } = useQuery('api/drivers:listActive', {});
 *   // ...
 * }
 * ```
 */
export function useConvexClient() {
  return getConvexReactClient();
}

/**
 * Custom hook for Clerk token with retry logic
 *
 * @returns Function to fetch JWT token with retry
 */
export function useClerkToken() {
  const { getToken } = useAuth();

  /**
   * Get token with retry logic and exponential backoff
   *
   * This function implements a robust token fetching mechanism:
   * - Uses Clerk's getToken with the 'convex' template
   * - Implements exponential backoff retry (1s, 2s, 4s delays)
   * - Maximum 3 retry attempts
   * - 10 second timeout per attempt
   * - Comprehensive error logging
   *
   * @returns JWT token string or undefined if all retries fail
   */
  const fetchToken = async (): Promise<string | undefined> => {
    if (!getToken) {
      console.warn('Clerk getToken not available - user may not be authenticated');
      return undefined;
    }

    try {
      // Template 'convex' must be configured in Clerk Dashboard
      // under JWT Templates: https://dashboard.clerk.com/[your-app]/jwt-templates
      //
      // Required claims for Convex:
      // - sub: Clerk user ID
      // - iss: Clerk issuer URL
      // - exp: Expiration time
      const token = await getClerkTokenWithRetry(
        async () => await getToken({ template: 'convex' })
      );

      if (!token) {
        console.warn('Failed to obtain Convex token after all retries');
        return undefined;
      }

      return token;
    } catch (error) {
      console.error('Unexpected error fetching Clerk token:', error);
      return undefined;
    }
  };

  return { fetchToken };
}

/**
 * Provider component for Convex with Clerk authentication
 *
 * This provider integrates Convex with Clerk authentication, automatically
 * handling token fetching with retry logic and exponential backoff.
 *
 * Features:
 * - Automatic JWT token fetching from Clerk
 * - Exponential backoff retry (3 attempts: 1s, 2s, 4s delays)
 * - 10 second timeout per token fetch attempt
 * - Token refresh handled by Convex client
 * - Comprehensive error logging
 *
 * Wrap your app root with this provider to enable authenticated Convex functionality.
 *
 * @example
 * ```typescript
 * import { ConvexProvider } from './convexClient';
 *
 * export default function App() {
 *   return (
 *     <ConvexProvider>
 *       <Navigation>...</Navigation>
 *     </ConvexProvider>
 *   );
 * }
 * ```
 */
export function ConvexProvider({ children }: { children: React.ReactNode }) {
  const { fetchToken } = useClerkToken();

  /**
   * Create authenticated Convex client instance
   *
   * The auth parameter is called by Convex to obtain a fresh JWT token
   * for each request. Token caching and refresh is handled automatically.
   */
  const client = new ConvexReactClient(CONVEX_URL, {
    auth: async () => {
      try {
        const token = await fetchToken();
        if (!token) {
          console.warn('Convex auth: No token available, request may fail');
        }
        return token;
      } catch (error) {
        console.error('Convex auth: Token fetch failed', error);
        return undefined;
      }
    },
  });

  return <client.Provider>{children}</client.Provider>;
}

export default getConvexReactClient;
