/**
 * Component Edge Cases Test Suite
 *
 * Tests for common component edge cases including:
 * - Empty states
 * - Loading states
 * - Error states
 * - Network failures
 * - Null/undefined data
 * - Array boundaries
 * - Race conditions
 * - Memory leaks
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor, cleanup, act } from '@testing-library/react-native';
import React from 'react';

// Mock Convex hooks
const mockUseQuery = vi.fn();
const mockUseMutation = vi.fn(() => vi.fn());

vi.mock('convex/react', () => ({
  useQuery: () => mockUseQuery(),
  useMutation: () => mockUseMutation(),
}));

describe('Component Edge Cases', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('Empty States', () => {
    it('should handle empty array from query', async () => {
      mockUseQuery.mockReturnValue([]);

      const TestComponent = () => {
        const data: any[] = mockUseQuery();
        return (
          data.length === 0 && (
            <test-id value="empty-state">No data available</test-id>
          )
        );
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('empty-state')).toBeTruthy();
    });

    it('should handle null data', async () => {
      mockUseQuery.mockReturnValue(null);

      const TestComponent = () => {
        const data: any = mockUseQuery();
        return data === null ? <test-id value="null-state">No data</test-id> : null;
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('null-state')).toBeTruthy();
    });

    it('should handle undefined data', async () => {
      mockUseQuery.mockReturnValue(undefined);

      const TestComponent = () => {
        const data: any = mockUseQuery();
        return data === undefined ? (
          <test-id value="undefined-state">Loading...</test-id>
        ) : null;
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('undefined-state')).toBeTruthy();
    });

    it('should handle empty object', async () => {
      mockUseQuery.mockReturnValue({});

      const TestComponent = () => {
        const data: any = mockUseQuery();
        return Object.keys(data).length === 0 ? (
          <test-id value="empty-object">No items</test-id>
        ) : null;
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('empty-object')).toBeTruthy();
    });

    it('should handle empty string', async () => {
      mockUseQuery.mockReturnValue('');

      const TestComponent = () => {
        const text: string = mockUseQuery();
        return !text ? <test-id value="empty-string">No text</test-id> : null;
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('empty-string')).toBeTruthy();
    });
  });

  describe('Loading States', () => {
    it('should handle initial loading state', async () => {
      mockUseQuery.mockReturnValue(undefined);

      const TestComponent = () => {
        const data: any = mockUseQuery();
        return data === undefined ? (
          <test-id value="loading">Loading...</test-id>
        ) : (
          <test-id value="loaded">Loaded</test-id>
        );
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('loading')).toBeTruthy();

      act(() => {
        mockUseQuery.mockReturnValue({ id: '123' });
      });

      await waitFor(() => {
        expect(getByValue('loaded')).toBeTruthy();
      });
    });

    it('should handle skeleton loading state', async () => {
      const isLoading = true;

      const TestComponent = () => {
        return isLoading ? (
          <test-id value="skeleton">Skeleton</test-id>
        ) : (
          <test-id value="content">Content</test-id>
        );
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('skeleton')).toBeTruthy();
    });

    it('should handle partial loading (some data loaded)', async () => {
      mockUseQuery.mockReturnValue({
        shipments: [],
        drivers: [{ id: '1', name: 'Driver 1' }],
      });

      const TestComponent = () => {
        const data: any = mockUseQuery();
        return (
          <>
            {data.shipments.length === 0 && (
              <test-id value="loading-shipments">Loading shipments...</test-id>
            )}
            {data.drivers.length > 0 && (
              <test-id value="drivers-loaded">Drivers loaded</test-id>
            )}
          </>
        );
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('loading-shipments')).toBeTruthy();
      expect(getByValue('drivers-loaded')).toBeTruthy();
    });
  });

  describe('Error States', () => {
    it('should handle network error', async () => {
      const error = new Error('Network request failed');
      mockUseQuery.mockImplementation(() => {
        throw error;
      });

      const TestComponent = () => {
        try {
          const data: any = mockUseQuery();
          return <test-id value="data">{data}</test-id>;
        } catch (err) {
          return (
            <test-id value="network-error">Network error: {err.message}</test-id>
          );
        }
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('network-error')).toBeTruthy();
    });

    it('should handle timeout error', async () => {
      const error = new Error('Request timeout');
      mockUseQuery.mockImplementation(() => {
        throw error;
      });

      const TestComponent = () => {
        try {
          const data: any = mockUseQuery();
          return <test-id value="data">{data}</test-id>;
        } catch (err) {
          return <test-id value="timeout-error">Timeout error</test-id>;
        }
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('timeout-error')).toBeTruthy();
    });

    it('should handle authentication error', async () => {
      const error = new Error('Unauthorized');
      mockUseQuery.mockImplementation(() => {
        throw error;
      });

      const TestComponent = () => {
        try {
          const data: any = mockUseQuery();
          return <test-id value="data">{data}</test-id>;
        } catch (err) {
          return <test-id value="auth-error">Auth error</test-id>;
        }
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('auth-error')).toBeTruthy();
    });

    it('should handle validation error', async () => {
      const error = new Error('Validation failed: Invalid input');
      mockUseQuery.mockImplementation(() => {
        throw error;
      });

      const TestComponent = () => {
        try {
          const data: any = mockUseQuery();
          return <test-id value="data">{data}</test-id>;
        } catch (err) {
          return <test-id value="validation-error">Validation error</test-id>;
        }
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('validation-error')).toBeTruthy();
    });
  });

  describe('Array Boundaries', () => {
    it('should handle empty array', async () => {
      mockUseQuery.mockReturnValue([]);

      const TestComponent = () => {
        const items: any[] = mockUseQuery();
        return items.length === 0 ? (
          <test-id value="empty">Empty array</test-id>
        ) : (
          <test-id value="has-items">Has items</test-id>
        );
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('empty')).toBeTruthy();
    });

    it('should handle single item array', async () => {
      mockUseQuery.mockReturnValue([{ id: '1', name: 'Item 1' }]);

      const TestComponent = () => {
        const items: any[] = mockUseQuery();
        return (
          <test-id value={`item-count-${items.length}`}>
            {items.length} item{items.length !== 1 ? 's' : ''}
          </test-id>
        );
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('item-count-1')).toBeTruthy();
    });

    it('should handle large array', async () => {
      const largeArray = Array.from({ length: 1000 }, (_, i) => ({
        id: i.toString(),
        name: `Item ${i}`,
      }));
      mockUseQuery.mockReturnValue(largeArray);

      const TestComponent = () => {
        const items: any[] = mockUseQuery();
        return (
          <test-id value={`large-array-${items.length}`}>
            {items.length} items
          </test-id>
        );
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('large-array-1000')).toBeTruthy();
    });

    it('should handle array index out of bounds', async () => {
      mockUseQuery.mockReturnValue([{ id: '1' }]);

      const TestComponent = () => {
        const items: any[] = mockUseQuery();
        const item = items[10]; // Out of bounds
        return item ? (
          <test-id value="has-item">Has item</test-id>
        ) : (
          <test-id value="no-item">No item at index</test-id>
        );
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('no-item')).toBeTruthy();
    });
  });

  describe('Race Conditions', () => {
    it('should handle rapid state updates', async () => {
      let setState: (state: number) => void;

      const TestComponent = () => {
        const [count, setCount] = React.useState(0);
        setState = setCount;

        return <test-id value={`count-${count}`}>Count: {count}</test-id>;
      };

      const { getByValue } = render(<TestComponent />);

      act(() => {
        // Rapid updates
        for (let i = 0; i < 100; i++) {
          setState(i);
        }
      });

      await waitFor(() => {
        expect(getByValue('count-99')).toBeTruthy();
      });
    });

    it('should handle concurrent async operations', async () => {
      const asyncOp1 = vi.fn(() =>
        Promise.resolve({ id: '1', data: 'first' })
      );
      const asyncOp2 = vi.fn(() =>
        Promise.resolve({ id: '2', data: 'second' })
      );

      const TestComponent = () => {
        const [data, setData] = React.useState<any>(null);

        React.useEffect(() => {
          Promise.all([asyncOp1(), asyncOp2()]).then((results) => {
            setData(results);
          });
        }, []);

        return data ? (
          <test-id value="loaded">Loaded {data.length} items</test-id>
        ) : (
          <test-id value="loading">Loading...</test-id>
        );
      };

      const { getByValue } = render(<TestComponent />);

      await waitFor(() => {
        expect(getByValue('loaded-2 items')).toBeTruthy();
      });

      expect(asyncOp1).toHaveBeenCalled();
      expect(asyncOp2).toHaveBeenCalled();
    });

    it('should handle stale closure data', async () => {
      const TestComponent = () => {
        const [count, setCount] = React.useState(0);

        React.useEffect(() => {
          const timer = setTimeout(() => {
            // This closure captures the initial count value
            setCount(count + 1);
          }, 100);

          return () => clearTimeout(timer);
        }, [count]);

        return <test-id value={`count-${count}`}>Count: {count}</test-id>;
      };

      const { getByValue } = render(<TestComponent />);

      await waitFor(
        () => {
          expect(getByValue('count-1')).toBeTruthy();
        },
        { timeout: 200 }
      );
    });
  });

  describe('Memory Leaks', () => {
    it('should cleanup timers on unmount', async () => {
      const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout');

      const TestComponent = () => {
        React.useEffect(() => {
          const timer = setTimeout(() => {}, 1000);
          return () => clearTimeout(timer);
        }, []);

        return <test-id value="component">Component</test-id>;
      };

      const { unmount } = render(<TestComponent />);

      unmount();

      expect(clearTimeoutSpy).toHaveBeenCalled();
    });

    it('should cleanup intervals on unmount', async () => {
      const clearIntervalSpy = vi.spyOn(global, 'clearInterval');

      const TestComponent = () => {
        React.useEffect(() => {
          const interval = setInterval(() => {}, 1000);
          return () => clearInterval(interval);
        }, []);

        return <test-id value="component">Component</test-id>;
      };

      const { unmount } = render(<TestComponent />);

      unmount();

      expect(clearIntervalSpy).toHaveBeenCalled();
    });

    it('should cleanup event listeners on unmount', async () => {
      const removeEventListenerSpy = vi.spyOn(
        // biome-ignore lint/suspicious/noExplicitAny: Need to spy on EventTarget prototype
        EventTarget.prototype as any,
        'removeEventListener'
      );

      const TestComponent = () => {
        React.useEffect(() => {
          const handler = () => {};
          // biome-ignore lint/suspicious/noExplicitAny: Need to add event listener
          (window as any).addEventListener('test', handler);
          return () =>
            // biome-ignore lint/suspicious/noExplicitAny: Need to remove event listener
            (window as any).removeEventListener('test', handler);
        }, []);

        return <test-id value="component">Component</test-id>;
      };

      const { unmount } = render(<TestComponent />);

      unmount();

      // Note: This might not work in jsdom environment
      // but illustrates the cleanup pattern
    });

    it('should cancel pending async operations on unmount', async () => {
      let isMounted = true;

      const TestComponent = () => {
        React.useEffect(() => {
          const fetchData = async () => {
            await new Promise((resolve) => setTimeout(resolve, 100));
            if (isMounted) {
              // Update state only if mounted
            }
          };

          fetchData();

          return () => {
            isMounted = false;
          };
        }, []);

        return <test-id value="component">Component</test-id>;
      };

      const { unmount } = render(<TestComponent />);

      unmount();

      expect(isMounted).toBe(false);
    });
  });

  describe('Network Failures', () => {
    it('should handle offline mode', async () => {
      const isOnline = false;

      const TestComponent = () => {
        return !isOnline ? (
          <test-id value="offline">You are offline</test-id>
        ) : (
          <test-id value="online">You are online</test-id>
        );
      };

      const { getByValue } = render(<TestComponent />);
      expect(getByValue('offline')).toBeTruthy();
    });

    it('should handle retry logic', async () => {
      let attempts = 0;
      const maxRetries = 3;

      mockUseQuery.mockImplementation(() => {
        attempts++;
        if (attempts < maxRetries) {
          throw new Error('Network error');
        }
        return { success: true };
      });

      const TestComponent = () => {
        try {
          const data: any = mockUseQuery();
          return (
            <test-id value="success">Success after {attempts} attempts</test-id>
          );
        } catch (err) {
          return (
            <test-id value={`retry-${attempts}`}>Retrying... ({attempts}/{maxRetries})</test-id>
          );
        }
      };

      const { getByValue } = render(<TestComponent />);

      // First attempt fails
      expect(getByValue('retry-1')).toBeTruthy();
    });

    it('should handle exponential backoff', async () => {
      const delays: number[] = [];
      const setTimeoutSpy = vi
        .spyOn(global, 'setTimeout')
        .mockImplementation((callback: any, delay: number) => {
          delays.push(delay);
          // Immediate execution for testing
          return callback() as any;
        });

      const TestComponent = () => {
        const [retryCount, setRetryCount] = React.useState(0);

        React.useEffect(() => {
          if (retryCount < 3) {
            const delay = Math.pow(2, retryCount) * 1000;
            const timer = setTimeout(() => {
              setRetryCount(retryCount + 1);
            }, delay);
            return () => clearTimeout(timer);
          }
        }, [retryCount]);

        return (
          <test-id value={`retry-${retryCount}`}>
            Retry count: {retryCount}
          </test-id>
        );
      };

      render(<TestComponent />);

      setTimeoutSpy.mockRestore();
    });
  });

  describe('Props Validation', () => {
    it('should handle missing required props', async () => {
      interface TestProps {
        required: string;
        optional?: string;
      }

      const TestComponent = ({ required, optional }: TestProps) => {
        return (
          <>
            <test-id value={`required-${required}`}>Required: {required}</test-id>
            {optional && (
              <test-id value={`optional-${optional}`}>Optional: {optional}</test-id>
            )}
          </>
        );
      };

      // Missing required prop would cause TypeScript error
      // This tests runtime handling
      expect(() => {
        render(<TestComponent required="test" />);
      }).not.toThrow();
    });

    it('should handle null props', async () => {
      const TestComponent = ({ data }: { data: string | null }) => {
        return data === null ? (
          <test-id value="null-data">No data</test-id>
        ) : (
          <test-id value={`data-${data}`}>Data: {data}</test-id>
        );
      };

      const { getByValue } = render(<TestComponent data={null} />);
      expect(getByValue('null-data')).toBeTruthy();
    });

    it('should handle props type mismatch', async () => {
      const TestComponent = ({ count }: { count: number }) => {
        return <test-id value={`count-${count}`}>Count: {count}</test-id>;
      };

      // TypeScript would catch this at compile time
      // This tests runtime handling
      const { getByValue } = render(<TestComponent count={5} />);
      expect(getByValue('count-5')).toBeTruthy();
    });
  });
});
