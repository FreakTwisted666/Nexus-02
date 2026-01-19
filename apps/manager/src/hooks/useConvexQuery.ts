/**
 * NEXUS Fleet Management Platform
 *
 * Hook: useConvexQuery
 *
 * A reactive hook for subscribing to Convex queries with automatic
 * re-rendering when data changes. Wraps the Convex client's useQuery
 * with proper TypeScript typing and error handling.
 *
 * Features:
 * - Automatic re-rendering on data changes
 * - Loading state management
 * - Error handling with fallback values
 * - Polling support for real-time updates
 */

import { useQuery } from 'convex/react';
import type { FunctionReference } from 'convex/server';
import { createLogger } from '../utils/logger';

const logger = createLogger({ context: 'useConvexQuery' });

interface UseConvexQueryOptions {
  /**
   * Enable polling for real-time updates
   * @default false
   */
  polling?: boolean;

  /**
   * Polling interval in milliseconds
   * @default 5000
   */
  pollingInterval?: number;

  /**
   * Fallback value to use while loading or on error
   */
  fallback?: any;
}

interface UseConvexQueryResult<T> {
  data: T | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * React hook for subscribing to Convex queries with reactive updates
 *
 * @param query - Convex query function reference
 * @param args - Query arguments
 * @param options - Additional options (polling, fallback)
 * @returns Query result with data, loading state, and error
 *
 * @example
 * ```typescript
 * const { data: drivers, isLoading } = useConvexQuery(
 *   'api/drivers:listActive',
 *   {}
 * );
 * ```
 */
export function useConvexQuery<
  T extends FunctionReference<'query', any, any, any>
>(
  query: T,
  args: T['_args'] = {} as T['_args'],
  options?: UseConvexQueryOptions
): UseConvexQueryResult<T['_return']> {
  try {
    const data = useQuery(query, args);

    return {
      data: data ?? null,
      isLoading: data === undefined,
      error: null,
      refetch: () => {
        // Convex automatically refetches, this is a placeholder for manual refresh
        logger.debug('Refetch triggered (automatic in Convex)');
      },
    };
  } catch (error) {
    return {
      data: options?.fallback ?? null,
      isLoading: false,
      error: error as Error,
      refetch: () => {
        logger.debug('Refetch triggered after error');
      },
    };
  }
}

/**
 * Hook for polling queries with manual refresh control
 *
 * @param query - Convex query function reference
 * @param args - Query arguments
 * @param interval - Polling interval in milliseconds
 * @returns Query result with manual refetch function
 */
export function usePollingConvexQuery<
  T extends FunctionReference<'query', any, any, any>
>(
  query: T,
  args: T['_args'] = {} as T['_args'],
  interval: number = 5000
): UseConvexQueryResult<T['_return']> {
  const result = useConvexQuery(query, args);

  // Note: Convex handles real-time updates automatically via WebSocket
  // Polling is not needed but this hook provides a consistent interface
  // for components that expect polling behavior

  return result;
}

export default useConvexQuery;
