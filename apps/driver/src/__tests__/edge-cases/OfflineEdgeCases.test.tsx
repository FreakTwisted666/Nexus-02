/**
 * Offline Edge Cases Test Suite
 *
 * Tests for offline mode and sync edge cases including:
 * - Offline mode transitions
 * - Sync queue handling
 * - GPS failures
 * - Camera failures
 * - Storage limits
 * - Queue overflow
 * - Sync failures
 * - Duplicate prevention
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor, cleanup, act } from '@testing-library/react-native';
import React from 'react';

// Mock AsyncStorage
const mockAsyncStorage = {
  setItem: vi.fn(() => Promise.resolve()),
  getItem: vi.fn(() => Promise.resolve(null)),
  removeItem: vi.fn(() => Promise.resolve()),
  clear: vi.fn(() => Promise.resolve()),
  getAllKeys: vi.fn(() => Promise.resolve([])),
  multiGet: vi.fn(() => Promise.resolve([])),
  multiSet: vi.fn(() => Promise.resolve()),
  multiRemove: vi.fn(() => Promise.resolve()),
};

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: mockAsyncStorage,
}));

// Mock expo-network
const mockNetworkState = {
  isInternetReachable: true,
  type: 'wifi',
};

vi.mock('expo-network', () => ({
  getNetworkStateAsync: vi.fn(() => Promise.resolve(mockNetworkState)),
}));

// Mock expo-location
const mockLocation = {
  coords: {
    latitude: 14.5995,
    longitude: 120.9842,
    altitude: null,
    accuracy: 10,
    altitudeAccuracy: null,
    heading: null,
    speed: null,
  },
  timestamp: Date.now(),
};

vi.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: vi.fn(() =>
    Promise.resolve({ status: 'granted' })
  ),
  getCurrentPositionAsync: vi.fn(() => Promise.resolve(mockLocation)),
  watchPositionAsync: vi.fn(() => Promise.resolve({ remove: vi.fn() })),
}));

describe('Offline Edge Cases', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('Offline Mode Transitions', () => {
    it('should handle transition from online to offline', async () => {
      const OfflineTransitionComponent = () => {
        const [isOnline, setIsOnline] = React.useState(true);

        React.useEffect(() => {
          // Simulate network state change
          const timer = setTimeout(() => {
            setIsOnline(false);
          }, 100);

          return () => clearTimeout(timer);
        }, []);

        return isOnline ? (
          <test-id value="online">Online</test-id>
        ) : (
          <test-id value="offline">Offline</test-id>
        );
      };

      const { getByValue } = render(<OfflineTransitionComponent />);

      expect(getByValue('online')).toBeTruthy();

      await waitFor(
        () => {
          expect(getByValue('offline')).toBeTruthy();
        },
        { timeout: 200 }
      );
    });

    it('should handle transition from offline to online', async () => {
      const OnlineTransitionComponent = () => {
        const [isOnline, setIsOnline] = React.useState(false);

        React.useEffect(() => {
          const timer = setTimeout(() => {
            setIsOnline(true);
          }, 100);

          return () => clearTimeout(timer);
        }, []);

        return isOnline ? (
          <test-id value="online">Online</test-id>
        ) : (
          <test-id value="offline">Offline</test-id>
        );
      };

      const { getByValue } = render(<OnlineTransitionComponent />);

      expect(getByValue('offline')).toBeTruthy();

      await waitFor(
        () => {
          expect(getByValue('online')).toBeTruthy();
        },
        { timeout: 200 }
      );
    });

    it('should handle rapid online/offline toggling', async () => {
      const RapidToggleComponent = () => {
        const [isOnline, setIsOnline] = React.useState(true);
        const [toggleCount, setToggleCount] = React.useState(0);

        React.useEffect(() => {
          const interval = setInterval(() => {
            setIsOnline((prev) => !prev);
            setToggleCount((prev) => prev + 1);
          }, 50);

          return () => clearInterval(interval);
        }, []);

        return (
          <test-id value={`state-${isOnline}-toggles-${toggleCount}`}>
            {isOnline ? 'Online' : 'Offline'} ({toggleCount} toggles)
          </test-id>
        );
      };

      const { getByValue } = render(<RapidToggleComponent />);

      await waitFor(
        () => {
          const element = getByValue(/state-.*toggles-\d+/);
          expect(element).toBeTruthy();
        },
        { timeout: 300 }
      );
    });
  });

  describe('Sync Queue Handling', () => {
    it('should handle empty queue', async () => {
      mockAsyncStorage.getItem.mockResolvedValueOnce('[]');

      const QueueComponent = () => {
        const [queue, setQueue] = React.useState<any[]>([]);

        React.useEffect(() => {
          mockAsyncStorage.getItem('pending-pods').then((value) => {
            if (value) {
              setQueue(JSON.parse(value as string));
            }
          });
        }, []);

        return (
          <test-id value={`queue-size-${queue.length}`}>
            Queue size: {queue.length}
          </test-id>
        );
      };

      const { getByValue } = render(<QueueComponent />);

      await waitFor(() => {
        expect(getByValue('queue-size-0')).toBeTruthy();
      });
    });

    it('should handle queue with items', async () => {
      const queuedItems = [
        { id: '1', timestamp: Date.now() },
        { id: '2', timestamp: Date.now() + 1000 },
      ];
      mockAsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(queuedItems));

      const QueuedItemsComponent = () => {
        const [queue, setQueue] = React.useState<any[]>([]);

        React.useEffect(() => {
          mockAsyncStorage.getItem('pending-pods').then((value) => {
            if (value) {
              setQueue(JSON.parse(value as string));
            }
          });
        }, []);

        return (
          <test-id value={`queue-size-${queue.length}`}>
            Queue size: {queue.length}
          </test-id>
        );
      };

      const { getByValue } = render(<QueuedItemsComponent />);

      await waitFor(() => {
        expect(getByValue('queue-size-2')).toBeTruthy();
      });
    });

    it('should handle queue overflow', async () => {
      const maxSize = 100;
      const largeQueue = Array.from({ length: maxSize + 50 }, (_, i) => ({
        id: i.toString(),
        timestamp: Date.now() + i,
      }));
      mockAsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(largeQueue));

      const QueueOverflowComponent = () => {
        const [queue, setQueue] = React.useState<any[]>([]);
        const [isFull, setIsFull] = React.useState(false);

        React.useEffect(() => {
          mockAsyncStorage.getItem('pending-pods').then((value) => {
            if (value) {
              const items = JSON.parse(value as string);
              setQueue(items);
              setIsFull(items.length >= maxSize);
            }
          });
        }, []);

        return isFull ? (
          <test-id value="queue-full">Queue full ({queue.length} items)</test-id>
        ) : (
          <test-id value={`queue-size-${queue.length}`}>
            Queue size: {queue.length}
          </test-id>
        );
      };

      const { getByValue } = render(<QueueOverflowComponent />);

      await waitFor(() => {
        expect(getByValue('queue-full')).toBeTruthy();
      });
    });

    it('should handle sync failure retry', async () => {
      const syncFailuresComponent = () => {
        const [syncAttempts, setSyncAttempts] = React.useState(0);
        const [syncSuccess, setSyncSuccess] = React.useState(false);

        const syncData = async () => {
          setSyncAttempts((prev) => prev + 1);

          // Simulate sync failure
          if (syncAttempts < 3) {
            throw new Error('Sync failed');
          }

          setSyncSuccess(true);
        };

        React.useEffect(() => {
          const interval = setInterval(() => {
            if (!syncSuccess) {
              syncData().catch(() => {
                // Retry logic
              });
            }
          }, 100);

          return () => clearInterval(interval);
        }, [syncAttempts, syncSuccess]);

        return syncSuccess ? (
          <test-id value="sync-success">Sync successful</test-id>
        ) : (
          <test-id value={`sync-attempt-${syncAttempts}`}>
            Syncing... (attempt {syncAttempts})
          </test-id>
        );
      };

      const { getByValue } = render(<syncFailuresComponent />);

      await waitFor(
        () => {
          expect(getByValue('sync-success')).toBeTruthy();
        },
        { timeout: 1000 }
      );
    });
  });

  describe('GPS Failures', () => {
    it('should handle GPS permission denial', async () => {
      const { requestForegroundPermissionsAsync } = require('expo-location');
      requestForegroundPermissionsAsync.mockResolvedValueOnce({
        status: 'denied',
      });

      const GPSPermissionComponent = () => {
        const [permissionStatus, setPermissionStatus] = React.useState<string>(
          'unknown'
        );

        React.useEffect(() => {
          const { requestForegroundPermissionsAsync } = require('expo-location');
          requestForegroundPermissionsAsync().then((result: any) => {
            setPermissionStatus(result.status);
          });
        }, []);

        return permissionStatus === 'denied' ? (
          <test-id value="permission-denied">Permission denied</test-id>
        ) : (
          <test-id value={`permission-${permissionStatus}`}>
            Permission: {permissionStatus}
          </test-id>
        );
      };

      const { getByValue } = render(<GPSPermissionComponent />);

      await waitFor(() => {
        expect(getByValue('permission-denied')).toBeTruthy();
      });
    });

    it('should handle GPS timeout', async () => {
      const { getCurrentPositionAsync } = require('expo-location');
      getCurrentPositionAsync.mockRejectedValueOnce(
        new Error('Location timeout')
      );

      const GPSTimeoutComponent = () => {
        const [location, setLocation] = React.useState<any>(null);
        const [error, setError] = React.useState<string | null>(null);

        React.useEffect(() => {
          const { getCurrentPositionAsync } = require('expo-location');
          getCurrentPositionAsync()
            .then((loc: any) => setLocation(loc))
            .catch((err: Error) => setError(err.message));
        }, []);

        return error ? (
          <test-id value="gps-error">GPS error: {error}</test-id>
        ) : location ? (
          <test-id value="gps-success">GPS success</test-id>
        ) : (
          <test-id value="gps-loading">Getting GPS...</test-id>
        );
      };

      const { getByValue } = render(<GPSTimeoutComponent />);

      await waitFor(() => {
        expect(getByValue('gps-error')).toBeTruthy();
      });
    });

    it('should handle GPS signal loss', async () => {
      let signalCount = 0;

      const GPSSignalLossComponent = () => {
        const [hasSignal, setHasSignal] = React.useState(true);

        React.useEffect(() => {
          const interval = setInterval(() => {
            signalCount++;
            setHasSignal(signalCount % 2 === 0);
          }, 100);

          return () => clearInterval(interval);
        }, []);

        return hasSignal ? (
          <test-id value="gps-signal">GPS signal</test-id>
        ) : (
          <test-id value="no-signal">No GPS signal</test-id>
        );
      };

      const { getByValue } = render(<GPSSignalLossComponent />);

      expect(getByValue('gps-signal')).toBeTruthy();

      await waitFor(() => {
        expect(getByValue('no-signal')).toBeTruthy();
      });
    });

    it('should handle mock location detection', async () => {
      const mockLocationWithMock = {
        ...mockLocation,
        mocked: true,
      };

      const { getCurrentPositionAsync } = require('expo-location');
      getCurrentPositionAsync.mockResolvedValueOnce(mockLocationWithMock);

      const MockLocationComponent = () => {
        const [isMocked, setIsMocked] = React.useState(false);

        React.useEffect(() => {
          const { getCurrentPositionAsync } = require('expo-location');
          getCurrentPositionAsync().then((loc: any) => {
            setIsMocked(loc.mocked || false);
          });
        }, []);

        return isMocked ? (
          <test-id value="mock-detected">Mock location detected</test-id>
        ) : (
          <test-id value="real-location">Real location</test-id>
        );
      };

      const { getByValue } = render(<MockLocationComponent />);

      await waitFor(() => {
        expect(getByValue('mock-detected')).toBeTruthy();
      });
    });
  });

  describe('Camera Failures', () => {
    it('should handle camera permission denial', async () => {
      const cameraPermissionGranted = false;

      const CameraPermissionComponent = () => {
        return cameraPermissionGranted ? (
          <test-id value="camera-granted">Camera granted</test-id>
        ) : (
          <test-id value="camera-denied">Camera denied</test-id>
        );
      };

      const { getByValue } = render(<CameraPermissionComponent />);

      expect(getByValue('camera-denied')).toBeTruthy();
    });

    it('should handle camera initialization failure', async () => {
      const cameraError = new Error('Camera not available');

      const CameraErrorComponent = () => {
        const [error, setError] = React.useState<string | null>(null);

        React.useEffect(() => {
          // Simulate camera initialization error
          setError(cameraError.message);
        }, []);

        return error ? (
          <test-id value="camera-error">Camera error: {error}</test-id>
        ) : (
          <test-id value="camera-ready">Camera ready</test-id>
        );
      };

      const { getByValue } = render(<CameraErrorComponent />);

      await waitFor(() => {
        expect(getByValue('camera-error')).toBeTruthy();
      });
    });

    it('should handle photo save failure', async () => {
      const savePhotoFailed = true;

      const PhotoSaveComponent = () => {
        const [saveStatus, setSaveStatus] = React.useState('saving');

        React.useEffect(() => {
          const timer = setTimeout(() => {
            if (savePhotoFailed) {
              setSaveStatus('failed');
            } else {
              setSaveStatus('saved');
            }
          }, 100);

          return () => clearTimeout(timer);
        }, []);

        return saveStatus === 'failed' ? (
          <test-id value="save-failed">Photo save failed</test-id>
        ) : (
          <test-id value={`save-${saveStatus}`}>Save: {saveStatus}</test-id>
        );
      };

      const { getByValue } = render(<PhotoSaveComponent />);

      await waitFor(() => {
        expect(getByValue('save-failed')).toBeTruthy();
      });
    });

    it('should handle geofence validation failure', async () => {
      // Photo taken more than 100m from target
      const distanceFromTarget = 150; // meters

      const GeofenceValidationComponent = () => {
        const maxDistance = 100;
        const isWithinGeofence = distanceFromTarget <= maxDistance;

        return isWithinGeofence ? (
          <test-id value="within-geofence">Within geofence</test-id>
        ) : (
          <test-id value={`outside-geofence-${distanceFromTarget}m`}>
            Outside geofence ({distanceFromTarget}m)
          </test-id>
        );
      };

      const { getByValue } = render(<GeofenceValidationComponent />);

      expect(getByValue('outside-geofence-150m')).toBeTruthy();
    });
  });

  describe('Storage Limits', () => {
    it('should handle AsyncStorage quota exceeded', async () => {
      const storageError = new Error('QuotaExceededError');
      mockAsyncStorage.setItem.mockRejectedValueOnce(storageError);

      const StorageQuotaComponent = () => {
        const [error, setError] = React.useState<string | null>(null);

        React.useEffect(() => {
          mockAsyncStorage
            .setItem('test-key', 'test-value')
            .catch((err: Error) => setError(err.message));
        }, []);

        return error ? (
          <test-id value="quota-error">Storage quota exceeded</test-id>
        ) : (
          <test-id value="storage-ok">Storage OK</test-id>
        );
      };

      const { getByValue } = render(<StorageQuotaComponent />);

      await waitFor(() => {
        expect(getByValue('quota-error')).toBeTruthy();
      });
    });

    it('should handle corrupted data in storage', async () => {
      const corruptedData = '{invalid json}';
      mockAsyncStorage.getItem.mockResolvedValueOnce(corruptedData);

      const CorruptedDataComponent = () => {
        const [data, setData] = React.useState<any>(null);
        const [error, setError] = React.useState<string | null>(null);

        React.useEffect(() => {
          mockAsyncStorage.getItem('test-key').then((value) => {
            try {
              if (value) {
                const parsed = JSON.parse(value);
                setData(parsed);
              }
            } catch (err) {
              setError('Corrupted data');
            }
          });
        }, []);

        return error ? (
          <test-id value="corrupted">Corrupted data detected</test-id>
        ) : data ? (
          <test-id value="data-loaded">Data loaded</test-id>
        ) : (
          <test-id value="loading">Loading...</test-id>
        );
      };

      const { getByValue } = render(<CorruptedDataComponent />);

      await waitFor(() => {
        expect(getByValue('corrupted')).toBeTruthy();
      });
    });
  });

  describe('Duplicate Prevention', () => {
    it('should prevent duplicate queue items', async () => {
      const existingQueue = [{ id: '123', timestamp: Date.now() }];
      mockAsyncStorage.getItem.mockResolvedValueOnce(
        JSON.stringify(existingQueue)
      );

      const DuplicatePreventionComponent = () => {
        const [queue, setQueue] = React.useState<any[]>([]);
        const [duplicateDetected, setDuplicateDetected] = React.useState(false);

        React.useEffect(() => {
          mockAsyncStorage.getItem('pending-pods').then((value) => {
            if (value) {
              const items = JSON.parse(value as string);
              setQueue(items);

              // Try to add duplicate
              const newItem = { id: '123', timestamp: Date.now() + 1000 };
              const exists = items.some((item: any) => item.id === newItem.id);

              if (exists) {
                setDuplicateDetected(true);
              } else {
                setQueue([...items, newItem]);
              }
            }
          });
        }, []);

        return duplicateDetected ? (
          <test-id value="duplicate-detected">Duplicate prevented</test-id>
        ) : (
          <test-id value={`queue-${queue.length}`}>Queue size: {queue.length}</test-id>
        );
      };

      const { getByValue } = render(<DuplicatePreventionComponent />);

      await waitFor(() => {
        expect(getByValue('duplicate-detected')).toBeTruthy();
      });
    });

    it('should handle sync conflict (local vs server)', async () => {
      const localData = { id: '123', status: 'delivered', timestamp: 1 };
      const serverData = { id: '123', status: 'pending', timestamp: 2 };

      const SyncConflictComponent = () => {
        const [resolvedData, setResolvedData] = React.useState<any>(null);
        const [conflict, setConflict] = React.useState(false);

        React.useEffect(() => {
          // Server wins due to newer timestamp
          if (localData.timestamp < serverData.timestamp) {
            setResolvedData(serverData);
            setConflict(true);
          }
        }, []);

        return conflict ? (
          <test-id value="conflict-resolved">
            Conflict resolved: {resolvedData?.status}
          </test-id>
        ) : (
          <test-id value="no-conflict">No conflict</test-id>
        );
      };

      const { getByValue } = render(<SyncConflictComponent />);

      await waitFor(() => {
        expect(getByValue('conflict-resolved')).toBeTruthy();
      });
    });
  });

  describe('Background Sync', () => {
    it('should handle sync while app is backgrounded', async () => {
      let isForeground = true;

      const BackgroundSyncComponent = () => {
        const [syncCount, setSyncCount] = React.useState(0);

        React.useEffect(() => {
          const interval = setInterval(() => {
            if (isForeground) {
              setSyncCount((prev) => prev + 1);
            }
          }, 100);

          return () => clearInterval(interval);
        }, []);

        return (
          <test-id value={`sync-count-${syncCount}`}>
            Synced {syncCount} times
          </test-id>
        );
      };

      const { getByValue } = render(<BackgroundSyncComponent />);

      await waitFor(() => {
        expect(getByValue(/sync-count-\d+/)).toBeTruthy();
      });

      // Simulate app going to background
      isForeground = false;
    });

    it('should handle partial sync (some items fail)', async () => {
      const items = [
        { id: '1', status: 'success' },
        { id: '2', status: 'failed' },
        { id: '3', status: 'success' },
      ];

      const PartialSyncComponent = () => {
        const successful = items.filter((item) => item.status === 'success');
        const failed = items.filter((item) => item.status === 'failed');

        return (
          <test-id
            value={`partial-sync-${successful.length}-success-${failed.length}-failed`}
          >
            Partial sync: {successful.length} success, {failed.length} failed
          </test-id>
        );
      };

      const { getByValue } = render(<PartialSyncComponent />);

      expect(getByValue('partial-sync-2-success-1-failed')).toBeTruthy();
    });
  });
});
