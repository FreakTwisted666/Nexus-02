/**
 * Offline Storage Service
 *
 * Manages AsyncStorage for offline data caching and queued actions
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Route, Shipment, QueuedAction } from '../types';

const STORAGE_KEYS = {
  CACHED_ROUTE: 'nexus_cached_route',
  CACHED_SHIPMENTS: 'nexus_cached_shipments',
  PENDING_ACTIONS: 'nexus_pending_actions',
  OFFLINE_MODE: 'nexus_offline_mode',
};

export class OfflineStorageService {
  /**
   * Cache route data for offline access
   */
  static async cacheRoute(route: Route): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.CACHED_ROUTE, JSON.stringify(route));
    } catch (error) {
      console.error('Failed to cache route:', error);
    }
  }

  /**
   * Get cached route data
   */
  static async getCachedRoute(): Promise<Route | null> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.CACHED_ROUTE);
      return data ? (JSON.parse(data) as Route) : null;
    } catch (error) {
      console.error('Failed to get cached route:', error);
      return null;
    }
  }

  /**
   * Cache shipments for offline access
   */
  static async cacheShipments(shipments: Shipment[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.CACHED_SHIPMENTS, JSON.stringify(shipments));
    } catch (error) {
      console.error('Failed to cache shipments:', error);
    }
  }

  /**
   * Get cached shipments
   */
  static async getCachedShipments(): Promise<Shipment[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.CACHED_SHIPMENTS);
      return data ? (JSON.parse(data) as Shipment[]) : [];
    } catch (error) {
      console.error('Failed to get cached shipments:', error);
      return [];
    }
  }

  /**
   * Queue an action for sync when online
   */
  static async queueAction(action: QueuedAction): Promise<void> {
    try {
      const existing = await AsyncStorage.getItem(STORAGE_KEYS.PENDING_ACTIONS);
      const actions: QueuedAction[] = existing ? JSON.parse(existing) : [];
      actions.push(action);
      await AsyncStorage.setItem(STORAGE_KEYS.PENDING_ACTIONS, JSON.stringify(actions));
    } catch (error) {
      console.error('Failed to queue action:', error);
    }
  }

  /**
   * Get all pending actions
   */
  static async getPendingActions(): Promise<QueuedAction[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.PENDING_ACTIONS);
      return data ? (JSON.parse(data) as QueuedAction[]) : [];
    } catch (error) {
      console.error('Failed to get pending actions:', error);
      return [];
    }
  }

  /**
   * Remove queued action after successful sync
   */
  static async removeAction(action: QueuedAction): Promise<void> {
    try {
      const existing = await AsyncStorage.getItem(STORAGE_KEYS.PENDING_ACTIONS);
      const actions: QueuedAction[] = existing ? JSON.parse(existing) : [];
      const filtered = actions.filter(
        (a) => a.timestamp !== action.timestamp || a.type !== action.type
      );
      await AsyncStorage.setItem(STORAGE_KEYS.PENDING_ACTIONS, JSON.stringify(filtered));
    } catch (error) {
      console.error('Failed to remove action:', error);
    }
  }

  /**
   * Clear all pending actions
   */
  static async clearPendingActions(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.PENDING_ACTIONS);
    } catch (error) {
      console.error('Failed to clear pending actions:', error);
    }
  }

  /**
   * Set offline mode flag
   */
  static async setOfflineMode(isOffline: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.OFFLINE_MODE, JSON.stringify(isOffline));
    } catch (error) {
      console.error('Failed to set offline mode:', error);
    }
  }

  /**
   * Check if currently in offline mode
   */
  static async isOfflineMode(): Promise<boolean> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.OFFLINE_MODE);
      return data ? JSON.parse(data) : false;
    } catch (error) {
      console.error('Failed to check offline mode:', error);
      return false;
    }
  }

  /**
   * Clear all cached data (for logout)
   */
  static async clearAll(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.CACHED_ROUTE,
        STORAGE_KEYS.CACHED_SHIPMENTS,
        STORAGE_KEYS.PENDING_ACTIONS,
        STORAGE_KEYS.OFFLINE_MODE,
      ]);
    } catch (error) {
      console.error('Failed to clear cached data:', error);
    }
  }
}
