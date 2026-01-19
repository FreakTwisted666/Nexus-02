/**
 * GPS Background Tracking Service
 *
 * Handles background GPS location tracking and network status monitoring.
 * Manages offline queue and synchronization.
 *
 * @module services/gps/backgroundTracking
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as Network from 'expo-network';

export const MAX_OFFLINE_QUEUE_SIZE = 100; // Maximum cached GPS points
export const OFFLINE_QUEUE_KEY = 'nexus_gps_queue';
export const NETWORK_CHECK_INTERVAL = 60000; // Check network every minute
export const SYNC_INTERVAL = 60000; // Sync offline queue every minute

/**
 * Queued GPS point for offline storage
 */
export interface QueuedGPSPoint {
  lat: number;
  lng: number;
  timestamp: number;
  accuracy: number;
  speed?: number;
  heading?: number;
  batteryLevel?: number;
}

/**
 * Check network connectivity
 */
export async function checkNetworkStatus(): Promise<boolean> {
  try {
    const networkState = await Network.getNetworkStateAsync();
    const isConnected = networkState.isInternetReachable ?? false;
    return isConnected;
  } catch (err) {
    console.warn('Failed to check network status:', err);
    return false;
  }
}

/**
 * Get offline queue from AsyncStorage
 */
export async function getOfflineQueue(): Promise<QueuedGPSPoint[]> {
  try {
    const queueJson = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
    return queueJson ? JSON.parse(queueJson) : [];
  } catch (err) {
    console.error('Failed to get offline queue:', err);
    return [];
  }
}

/**
 * Save GPS point to offline queue
 */
export async function saveToOfflineQueue(point: QueuedGPSPoint): Promise<void> {
  try {
    const queue = await getOfflineQueue();

    // Don't let queue grow indefinitely
    const trimmedQueue = queue.slice(-MAX_OFFLINE_QUEUE_SIZE + 1);
    trimmedQueue.push(point);

    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(trimmedQueue));
  } catch (err) {
    console.error('Failed to save to offline queue:', err);
  }
}

/**
 * Clear offline queue after successful sync
 */
export async function clearOfflineQueue(): Promise<void> {
  try {
    await AsyncStorage.removeItem(OFFLINE_QUEUE_KEY);
  } catch (err) {
    console.error('Failed to clear offline queue:', err);
  }
}

/**
 * Batch upload queued GPS points
 */
export async function syncOfflineQueue(
  convexClient: any,
  isOnline: boolean
): Promise<void> {
  if (!isOnline || !convexClient) {
    return;
  }

  try {
    const queue = await getOfflineQueue();

    if (queue.length === 0) {
      return;
    }

    // Upload in batches of 50
    const batchSize = 50;
    for (let i = 0; i < queue.length; i += batchSize) {
      const batch = queue.slice(i, i + batchSize);

      try {
        await convexClient.mutation('gps_logs:batchLog', {
          logs: batch,
        });
      } catch (err) {
        console.error('Failed to upload batch:', err);
        // Keep failed batches in queue
        await AsyncStorage.setItem(
          OFFLINE_QUEUE_KEY,
          JSON.stringify(queue.slice(i))
        );
        return;
      }
    }

    // Clear queue after successful upload
    await clearOfflineQueue();
  } catch (err) {
    console.error('Failed to sync offline queue:', err);
  }
}

/**
 * Send GPS log to Convex
 */
export async function sendGPSLog(
  convexClient: any,
  location: Location.LocationObject,
  batteryLvl?: number,
  isMockLocation: boolean,
  saveToOfflineQueueFn: (point: QueuedGPSPoint) => Promise<void>
): Promise<void> {
  if (!convexClient) {
    throw new Error('Convex client not available');
  }

  // Convert speed from m/s to km/h for storage
  const speedKmh =
    location.coords.speed !== null && location.coords.speed !== undefined
      ? location.coords.speed * 3.6
      : undefined;

  const gpsData = {
    lat: location.coords.latitude ?? 0,
    lng: location.coords.longitude ?? 0,
    timestamp: location.timestamp ?? Date.now(),
    accuracy: location.coords.accuracy ?? 0,
    speed: speedKmh,
    heading: location.coords.heading ?? undefined,
    isMockLocation: isMockLocation,
    isVPNDetected: false, // VPN detection handled separately
    batteryLevel: batteryLvl,
  };

  try {
    await convexClient.mutation('gps_logs:log', gpsData);
  } catch (err) {
    // If network error, queue for offline sync
    if (err instanceof Error && err.message.includes('network')) {
      await saveToOfflineQueueFn(gpsData);
      throw err;
    }
    throw err;
  }
}
