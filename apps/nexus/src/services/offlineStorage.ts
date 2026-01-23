/**
 * NEXUS Mobile App - Offline Storage Service
 *
 * Handles offline data storage using AsyncStorage for queues,
 * cached routes, and shipments. Supports sync when connection is restored.
 *
 * @module src/services/offlineStorage
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { QueuedAction, Route, Shipment } from '../types';

// Storage keys
const STORAGE_KEYS = {
  QUEUED_ACTIONS: 'nexus_queued_actions',
  CACHED_ROUTE: 'nexus_cached_route',
  CACHED_SHIPMENTS: 'nexus_cached_shipments',
  OFFLINE_MODE: 'nexus_offline_mode',
} as const;

/**
 * Offline Storage Service
 */
export const OfflineStorageService = {
  /**
   * Queue an action for offline sync
   */
  async queueAction(action: QueuedAction): Promise<void> {
    try {
      const existing = await AsyncStorage.getItem(STORAGE_KEYS.QUEUED_ACTIONS);
      const actions: QueuedAction[] = existing ? JSON.parse(existing) : [];

      actions.push(action);
      await AsyncStorage.setItem(STORAGE_KEYS.QUEUED_ACTIONS, JSON.stringify(actions));
    } catch (error) {
      console.error('Failed to queue action:', error);
      throw error;
    }
  },

  /**
   * Get all queued actions
   */
  async getQueuedActions(): Promise<QueuedAction[]> {
    try {
      const existing = await AsyncStorage.getItem(STORAGE_KEYS.QUEUED_ACTIONS);
      return existing ? JSON.parse(existing) : [];
    } catch (error) {
      console.error('Failed to get queued actions:', error);
      return [];
    }
  },

  /**
   * Remove queued actions after successful sync
   */
  async clearQueuedActions(actionIds?: string[]): Promise<void> {
    try {
      if (actionIds) {
        // Remove specific actions
        const existing = await AsyncStorage.getItem(STORAGE_KEYS.QUEUED_ACTIONS);
        const actions: QueuedAction[] = existing ? JSON.parse(existing) : [];
        const filtered = actions.filter(a => !actionIds.includes(`${a.timestamp}_${a.shipmentId}`));
        await AsyncStorage.setItem(STORAGE_KEYS.QUEUED_ACTIONS, JSON.stringify(filtered));
      } else {
        // Clear all
        await AsyncStorage.removeItem(STORAGE_KEYS.QUEUED_ACTIONS);
      }
    } catch (error) {
      console.error('Failed to clear queued actions:', error);
      throw error;
    }
  },

  /**
   * Cache route data for offline access
   */
  async cacheRoute(route: Route): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.CACHED_ROUTE, JSON.stringify(route));
    } catch (error) {
      console.error('Failed to cache route:', error);
      throw error;
    }
  },

  /**
   * Get cached route
   */
  async getCachedRoute(): Promise<Route | null> {
    try {
      const cached = await AsyncStorage.getItem(STORAGE_KEYS.CACHED_ROUTE);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      console.error('Failed to get cached route:', error);
      return null;
    }
  },

  /**
   * Clear cached route
   */
  async clearCachedRoute(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.CACHED_ROUTE);
    } catch (error) {
      console.error('Failed to clear cached route:', error);
    }
  },

  /**
   * Cache shipments for offline access
   */
  async cacheShipments(shipments: Shipment[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.CACHED_SHIPMENTS, JSON.stringify(shipments));
    } catch (error) {
      console.error('Failed to cache shipments:', error);
      throw error;
    }
  },

  /**
   * Get cached shipments
   */
  async getCachedShipments(): Promise<Shipment[]> {
    try {
      const cached = await AsyncStorage.getItem(STORAGE_KEYS.CACHED_SHIPMENTS);
      return cached ? JSON.parse(cached) : [];
    } catch (error) {
      console.error('Failed to get cached shipments:', error);
      return [];
    }
  },

  /**
   * Set offline mode status
   */
  async setOfflineMode(isOffline: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.OFFLINE_MODE, JSON.stringify(isOffline));
    } catch (error) {
      console.error('Failed to set offline mode:', error);
    }
  },

  /**
   * Get offline mode status
   */
  async getOfflineMode(): Promise<boolean> {
    try {
      const cached = await AsyncStorage.getItem(STORAGE_KEYS.OFFLINE_MODE);
      return cached ? JSON.parse(cached) : false;
    } catch (error) {
      console.error('Failed to get offline mode:', error);
      return false;
    }
  },

  /**
   * Clear all cached data
   */
  async clearAll(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.QUEUED_ACTIONS,
        STORAGE_KEYS.CACHED_ROUTE,
        STORAGE_KEYS.CACHED_SHIPMENTS,
      ]);
    } catch (error) {
      console.error('Failed to clear all cached data:', error);
      throw error;
    }
  },
};
