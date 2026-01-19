/**
 * NEXUS Fleet Management Platform
 *
 * Hook: useOfflineQueue
 *
 * Manages offline operation queuing for POD captures, status updates,
 * and GPS sync when network connectivity is unavailable.
 *
 * Features:
 * - Queue operations for offline execution
 * - Automatic sync when connectivity restored
 * - Persistent storage with AsyncStorage
 * - Retry with exponential backoff
 * - Queue status monitoring
 * - Conflict resolution
 *
 * @module apps/driver/hooks/useOfflineQueue
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import { createLogger } from '../utils/logger';

const logger = createLogger({ context: 'useOfflineQueue' });

// Constants
const QUEUE_KEY = 'nexus_offline_queue';
const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY = 1000; // 1 second

/**
 * Types of operations that can be queued
 */
type OperationType =
  | 'pod_capture'
  | 'status_update'
  | 'gps_sync'
  | 'signature_capture'
  | 'exception_report';

/**
 * Queued operation item
 */
interface QueuedOperation {
  id: string;
  type: OperationType;
  payload: Record<string, unknown>;
  timestamp: number;
  retries: number;
  status: 'pending' | 'syncing' | 'failed' | 'completed';
  error?: string;
}

/**
 * Queue status summary
 */
interface QueueStatus {
  totalItems: number;
  pending: number;
  syncing: number;
  failed: number;
  completed: number;
  lastSyncAttempt: number | null;
  isOnline: boolean;
}

/**
 * Hook return type
 */
interface UseOfflineQueueReturn {
  // Queue management
  enqueue: (type: OperationType, payload: Record<string, unknown>) => Promise<string>;
  dequeue: (id: string) => Promise<void>;
  clearQueue: () => Promise<void>;
  clearCompleted: () => Promise<void>;

  // Sync operations
  syncNow: () => Promise<void>;
  retryFailed: () => Promise<void>;

  // Queue state
  queue: QueuedOperation[];
  status: QueueStatus;
  isOnline: boolean;
  isSyncing: boolean;
  error: string | null;
}

/**
 * Generate unique ID for queue items
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Hook for offline queue management
 *
 * @param convexClient - Convex client for mutations
 * @param autoSync - Whether to auto-sync when online (default: true)
 * @returns Queue management functions and state
 *
 * @example
 * ```typescript
 * const { enqueue, syncNow, status, isOnline } = useOfflineQueue(convex);
 *
 * // Queue a POD capture for offline sync
 * await enqueue('pod_capture', {
 *   shipmentId: 'ship_123',
 *   photoUri: 'file://...',
 *   signature: '...',
 *   timestamp: Date.now(),
 * });
 *
 * // Force immediate sync
 * await syncNow();
 * ```
 */
export function useOfflineQueue(
  convexClient: any,
  autoSync: boolean = true
): UseOfflineQueueReturn {
  const [queue, setQueue] = useState<QueuedOperation[]>([]);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncAttempt, setLastSyncAttempt] = useState<number | null>(null);

  const syncInProgressRef = useRef<boolean>(false);

  /**
   * Load queue from AsyncStorage
   */
  const loadQueue = useCallback(async (): Promise<void> => {
    try {
      const stored = await AsyncStorage.getItem(QUEUE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as QueuedOperation[];
        setQueue(parsed);
      }
    } catch (err) {
      logger.error('Failed to load queue', undefined, err);
    }
  }, []);

  /**
   * Save queue to AsyncStorage
   */
  const saveQueue = useCallback(async (items: QueuedOperation[]): Promise<void> => {
    try {
      await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(items));
    } catch (err) {
      logger.error('Failed to save queue', undefined, err);
    }
  }, []);

  /**
   * Check network connectivity
   */
  const checkNetwork = useCallback(async (): Promise<boolean> => {
    try {
      const state = await Network.getNetworkStateAsync();
      const connected = state.isInternetReachable ?? false;
      setIsOnline(connected);
      return connected;
    } catch (err) {
      logger.warn('Network check failed', { message: err instanceof Error ? err.message : String(err) });
      setIsOnline(false);
      return false;
    }
  }, []);

  /**
   * Enqueue an operation
   */
  const enqueue = useCallback(
    async (type: OperationType, payload: Record<string, unknown>): Promise<string> => {
      const operation: QueuedOperation = {
        id: generateId(),
        type,
        payload,
        timestamp: Date.now(),
        retries: 0,
        status: 'pending',
      };

      const newQueue = [...queue, operation];
      setQueue(newQueue);
      await saveQueue(newQueue);

      return operation.id;
    },
    [queue, saveQueue]
  );

  /**
   * Remove an operation from queue
   */
  const dequeue = useCallback(
    async (id: string): Promise<void> => {
      const newQueue = queue.filter((op) => op.id !== id);
      setQueue(newQueue);
      await saveQueue(newQueue);
    },
    [queue, saveQueue]
  );

  /**
   * Clear entire queue
   */
  const clearQueue = useCallback(async (): Promise<void> => {
    setQueue([]);
    await AsyncStorage.removeItem(QUEUE_KEY);
  }, []);

  /**
   * Clear only completed items
   */
  const clearCompleted = useCallback(async (): Promise<void> => {
    const newQueue = queue.filter((op) => op.status !== 'completed');
    setQueue(newQueue);
    await saveQueue(newQueue);
  }, [queue, saveQueue]);

  /**
   * Process a single operation
   */
  const processOperation = useCallback(
    async (operation: QueuedOperation): Promise<boolean> => {
      try {
        switch (operation.type) {
          case 'pod_capture':
            await convexClient.mutation('shipments:capturePOD', operation.payload);
            break;
          case 'status_update':
            await convexClient.mutation('shipments:updateStatus', operation.payload);
            break;
          case 'gps_sync':
            await convexClient.mutation('gps:batchSync', operation.payload);
            break;
          case 'signature_capture':
            await convexClient.mutation('shipments:captureSignature', operation.payload);
            break;
          case 'exception_report':
            await convexClient.mutation('shipments:reportException', operation.payload);
            break;
          default:
            logger.warn('Unknown operation type', { type: operation.type });
            return false;
        }
        return true;
      } catch (err) {
        logger.error('Operation failed', undefined, err);
        return false;
      }
    },
    [convexClient]
  );

  /**
   * Sync all pending operations
   */
  const syncNow = useCallback(async (): Promise<void> => {
    if (syncInProgressRef.current) {
      return;
    }

    const online = await checkNetwork();
    if (!online) {
      setError('No network connectivity');
      return;
    }

    syncInProgressRef.current = true;
    setIsSyncing(true);
    setError(null);
    setLastSyncAttempt(Date.now());

    const pendingOps = queue.filter((op) => op.status === 'pending' || op.status === 'failed');
    let successCount = 0;
    let failCount = 0;

    for (const op of pendingOps) {
      // Update to syncing status
      const updatedQueue = queue.map((q) =>
        q.id === op.id ? { ...q, status: 'syncing' as const } : q
      );
      setQueue(updatedQueue);

      const success = await processOperation(op);

      if (success) {
        successCount++;
        // Mark as completed
        const finalQueue = queue.map((q) =>
          q.id === op.id ? { ...q, status: 'completed' as const } : q
        );
        setQueue(finalQueue);
        await saveQueue(finalQueue);
      } else {
        failCount++;
        const newRetries = op.retries + 1;
        const finalQueue = queue.map((q) =>
          q.id === op.id
            ? {
                ...q,
                status: newRetries >= MAX_RETRIES ? ('failed' as const) : ('pending' as const),
                retries: newRetries,
                error: 'Sync failed',
              }
            : q
        );
        setQueue(finalQueue);
        await saveQueue(finalQueue);

        // Exponential backoff wait
        await new Promise((resolve) =>
          setTimeout(resolve, INITIAL_RETRY_DELAY * Math.pow(2, newRetries))
        );
      }
    }

    if (failCount > 0) {
      setError(`${failCount} operations failed`);
    }

    syncInProgressRef.current = false;
    setIsSyncing(false);
  }, [queue, checkNetwork, processOperation, saveQueue]);

  /**
   * Retry all failed operations
   */
  const retryFailed = useCallback(async (): Promise<void> => {
    const resetQueue = queue.map((op) =>
      op.status === 'failed' ? { ...op, status: 'pending' as const, retries: 0 } : op
    );
    setQueue(resetQueue);
    await saveQueue(resetQueue);
    await syncNow();
  }, [queue, saveQueue, syncNow]);

  /**
   * Calculate queue status
   */
  const status: QueueStatus = {
    totalItems: queue.length,
    pending: queue.filter((op) => op.status === 'pending').length,
    syncing: queue.filter((op) => op.status === 'syncing').length,
    failed: queue.filter((op) => op.status === 'failed').length,
    completed: queue.filter((op) => op.status === 'completed').length,
    lastSyncAttempt,
    isOnline,
  };

  /**
   * Initial load and network monitoring
   */
  useEffect(() => {
    loadQueue();
    checkNetwork();

    // Set up periodic network check
    const interval = setInterval(() => {
      checkNetwork();
    }, 30000); // Every 30 seconds

    return () => clearInterval(interval);
  }, [loadQueue, checkNetwork]);

  /**
   * Auto-sync when coming online
   */
  useEffect(() => {
    if (autoSync && isOnline && status.pending > 0 && !isSyncing) {
      syncNow();
    }
  }, [autoSync, isOnline, status.pending, isSyncing, syncNow]);

  return {
    enqueue,
    dequeue,
    clearQueue,
    clearCompleted,
    syncNow,
    retryFailed,
    queue,
    status,
    isOnline,
    isSyncing,
    error,
  };
}

export default useOfflineQueue;
