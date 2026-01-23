/**
 * Mock for the 'convex/react' package.
 * This avoids esbuild typeof errors when importing convex/react hooks in tests.
 */

import { vi } from 'vitest';

export const useQuery = vi.fn(() => undefined);
export const useMutation = vi.fn(() => vi.fn());
export const useAction = vi.fn(() => vi.fn());
export const usePaginatedQuery = vi.fn(() => ({
  results: [],
  status: 'LoadingFirstPage',
  isLoading: true,
  loadMore: vi.fn(),
  hasNext: false,
}));

export const ConvexProvider = ({ children }: { children: any }) => children;
export const ConvexClientProvider = ({ children }: { children: any }) => children;

export default {
  useQuery,
  useMutation,
  useAction,
  usePaginatedQuery,
  ConvexProvider,
  ConvexClientProvider,
};
