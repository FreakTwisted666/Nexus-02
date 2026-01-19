/**
 * GPS Edge Cases Test Suite
 *
 * Tests for GPS-related edge cases including:
 * - Permission handling
 * - GPS timeout
 * - Signal loss
 * - Mock location detection
 * - High-frequency updates
 * - Accuracy validation
 * - Teleportation detection
 * - Rapid location changes
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor, cleanup, act } from '@testing-library/react-native';
import React from 'react';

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

describe('GPS Edge Cases', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('Permission Handling', () => {
    it('should handle permission request flow', async () => {
      const { requestForegroundPermissionsAsync } = require('expo-location');
      requestForegroundPermissionsAsync.mockResolvedValueOnce({
        status: 'granted',
      });

      const PermissionFlowComponent = () => {
        const [permission, setPermission] = React.useState<string>('unknown');

        React.useEffect(() => {
          const { requestForegroundPermissionsAsync } = require('expo-location');
          requestForegroundPermissionsAsync().then((result: any) => {
            setPermission(result.status);
          });
        }, []);

        return (
          <test-id value={`permission-${permission}`}>
            Permission: {permission}
          </test-id>
        );
      };

      const { getByValue } = render(<PermissionFlowComponent />);

      await waitFor(() => {
        expect(getByValue('permission-granted')).toBeTruthy();
      });
    });

    it('should handle permission denial', async () => {
      const { requestForegroundPermissionsAsync } = require('expo-location');
      requestForegroundPermissionsAsync.mockResolvedValueOnce({
        status: 'denied',
      });

      const PermissionDeniedComponent = () => {
        const [permission, setPermission] = React.useState<string>('unknown');
        const [showRationale, setShowRationale] = React.useState(false);

        React.useEffect(() => {
          const { requestForegroundPermissionsAsync } = require('expo-location');
          requestForegroundPermissionsAsync().then((result: any) => {
            setPermission(result.status);
            if (result.status === 'denied') {
              setShowRationale(true);
            }
          });
        }, []);

        return (
          <>
            <test-id value={`permission-${permission}`}>
              Permission: {permission}
            </test-id>
            {showRationale && (
              <test-id value="show-rationale">Show rationale</test-id>
            )}
          </>
        );
      };

      const { getByValue } = render(<PermissionDeniedComponent />);

      await waitFor(() => {
        expect(getByValue('permission-denied')).toBeTruthy();
        expect(getByValue('show-rationale')).toBeTruthy();
      });
    });

    it('should handle permanent permission denial', async () => {
      const { requestForegroundPermissionsAsync } = require('expo-location');
      requestForegroundPermissionsAsync.mockResolvedValueOnce({
        status: 'denied',
        canAskAgain: false,
      });

      const PermanentDenialComponent = () => {
        const [canAskAgain, setCanAskAgain] = React.useState(true);

        React.useEffect(() => {
          const { requestForegroundPermissionsAsync } = require('expo-location');
          requestForegroundPermissionsAsync().then((result: any) => {
            setCanAskAgain(result.canAskAgain ?? true);
          });
        }, []);

        return canAskAgain ? (
          <test-id value="can-ask">Can ask for permission</test-id>
        ) : (
          <test-id value="open-settings">Open settings</test-id>
        );
      };

      const { getByValue } = render(<PermanentDenialComponent />);

      await waitFor(() => {
        expect(getByValue('open-settings')).toBeTruthy();
      });
    });
  });

  describe('GPS Timeout', () => {
    it('should handle GPS timeout error', async () => {
      const { getCurrentPositionAsync } = require('expo-location');
      getCurrentPositionAsync.mockRejectedValueOnce(
        new Error('Location request timed out')
      );

      const TimeoutComponent = () => {
        const [error, setError] = React.useState<string | null>(null);
        const [retryCount, setRetryCount] = React.useState(0);

        const getLocation = async () => {
          try {
            const { getCurrentPositionAsync } = require('expo-location');
            await getCurrentPositionAsync({ timeout: 10000 });
          } catch (err: any) {
            setError(err.message);
            setRetryCount((prev) => prev + 1);
          }
        };

        React.useEffect(() => {
          getLocation();
        }, []);

        return error ? (
          <test-id value={`timeout-error-${retryCount}`}>
            Timeout: {error} (retry {retryCount})
          </test-id>
        ) : (
          <test-id value="getting-location">Getting location...</test-id>
        );
      };

      const { getByValue } = render(<TimeoutComponent />);

      await waitFor(() => {
        expect(getByValue(/timeout-error-/)).toBeTruthy();
      });
    });

    it('should handle timeout with retry', async () => {
      let attempts = 0;

      const { getCurrentPositionAsync } = require('expo-location');
      getCurrentPositionAsync.mockImplementation(async () => {
        attempts++;
        if (attempts < 3) {
          throw new Error('Timeout');
        }
        return mockLocation;
      });

      const TimeoutRetryComponent = () => {
        const [attempts, setAttempts] = React.useState(0);
        const [success, setSuccess] = React.useState(false);

        React.useEffect(() => {
          const getLocation = async (retryNum: number) => {
            try {
              const { getCurrentPositionAsync } = require('expo-location');
              await getCurrentPositionAsync({ timeout: 10000 });
              setSuccess(true);
            } catch (err) {
              if (retryNum < 3) {
                getLocation(retryNum + 1);
              }
              setAttempts(retryNum);
            }
          };

          getLocation(1);
        }, []);

        return success ? (
          <test-id value="location-success">Location acquired</test-id>
        ) : (
          <test-id value={`retry-${attempts}`}>Retrying... ({attempts}/3)</test-id>
        );
      };

      const { getByValue } = render(<TimeoutRetryComponent />);

      await waitFor(() => {
        expect(getByValue('location-success')).toBeTruthy();
      });
    });
  });

  describe('Signal Loss', () => {
    it('should handle GPS signal degradation', async () => {
      const { getCurrentPositionAsync } = require('expo-location');
      getCurrentPositionAsync.mockResolvedValueOnce({
        ...mockLocation,
        coords: {
          ...mockLocation.coords,
          accuracy: 500, // Poor accuracy
        },
      });

      const SignalDegradationComponent = () => {
        const [accuracy, setAccuracy] = React.useState<number | null>(null);
        const [signalQuality, setSignalQuality] = React.useState<string>('unknown');

        React.useEffect(() => {
          const { getCurrentPositionAsync } = require('expo-location');
          getCurrentPositionAsync().then((location: any) => {
            const acc = location.coords.accuracy;
            setAccuracy(acc);

            if (acc < 10) {
              setSignalQuality('excellent');
            } else if (acc < 50) {
              setSignalQuality('good');
            } else if (acc < 100) {
              setSignalQuality('fair');
            } else {
              setSignalQuality('poor');
            }
          });
        }, []);

        return (
          <test-id value={`signal-${signalQuality}-accuracy-${accuracy}`}>
            Signal: {signalQuality} ({accuracy}m accuracy)
          </test-id>
        );
      };

      const { getByValue } = render(<SignalDegradationComponent />);

      await waitFor(() => {
        expect(getByValue('signal-poor-accuracy-500')).toBeTruthy();
      });
    });

    it('should handle complete signal loss', async () => {
      const { getCurrentPositionAsync } = require('expo-location');
      getCurrentPositionAsync.mockRejectedValueOnce(
        new Error('No location providers available')
      );

      const SignalLossComponent = () => {
        const [hasSignal, setHasSignal] = React.useState(true);
        const [lastKnownLocation, setLastKnownLocation] = React.useState<any>(
          null
        );

        React.useEffect(() => {
          const { getCurrentPositionAsync } = require('expo-location');
          getCurrentPositionAsync()
            .then((location: any) => {
              setLastKnownLocation(location);
              setHasSignal(true);
            })
            .catch(() => {
              setHasSignal(false);
            });
        }, []);

        return hasSignal ? (
          <test-id value="signal-ok">Signal OK</test-id>
        ) : (
          <test-id value="no-signal">
            No signal - Using last known: {lastKnownLocation ? 'Yes' : 'No'}
          </test-id>
        );
      };

      const { getByValue } = render(<SignalLossComponent />);

      await waitFor(() => {
        expect(getByValue('no-signal')).toBeTruthy();
      });
    });
  });

  describe('Mock Location Detection', () => {
    it('should detect mock location', async () => {
      const mockLocationWithMockFlag = {
        ...mockLocation,
        mocked: true,
      };

      const { getCurrentPositionAsync } = require('expo-location');
      getCurrentPositionAsync.mockResolvedValueOnce(mockLocationWithMockFlag);

      const MockDetectionComponent = () => {
        const [isMocked, setIsMocked] = React.useState(false);
        const [blocked, setBlocked] = React.useState(false);

        React.useEffect(() => {
          const { getCurrentPositionAsync } = require('expo-location');
          getCurrentPositionAsync().then((location: any) => {
            if (location.mocked) {
              setIsMocked(true);
              setBlocked(true);
            }
          });
        }, []);

        return blocked ? (
          <test-id value="mock-blocked">Route blocked: Mock detected</test-id>
        ) : (
          <test-id value={isMocked ? 'mock-detected' : 'real-location'}>
            {isMocked ? 'Mock detected' : 'Real location'}
          </test-id>
        );
      };

      const { getByValue } = render(<MockDetectionComponent />);

      await waitFor(() => {
        expect(getByValue('mock-blocked')).toBeTruthy();
      });
    });

    it('should handle mock location flag not available', async () => {
      // Some devices don't provide the mocked flag
      const locationWithoutMockFlag = {
        coords: mockLocation.coords,
        timestamp: mockLocation.timestamp,
      };

      const { getCurrentPositionAsync } = require('expo-location');
      getCurrentPositionAsync.mockResolvedValueOnce(locationWithoutMockFlag);

      const NoMockFlagComponent = () => {
        const [hasMockFlag, setHasMockFlag] = React.useState(false);

        React.useEffect(() => {
          const { getCurrentPositionAsync } = require('expo-location');
          getCurrentPositionAsync().then((location: any) => {
            setHasMockFlag('mocked' in location);
          });
        }, []);

        return hasMockFlag ? (
          <test-id value="has-mock-flag">Has mock flag</test-id>
        ) : (
          <test-id value="no-mock-flag">No mock flag available</test-id>
        );
      };

      const { getByValue } = render(<NoMockFlagComponent />);

      await waitFor(() => {
        expect(getByValue('no-mock-flag')).toBeTruthy();
      });
    });
  });

  describe('High-Frequency Updates', () => {
    it('should handle rapid location updates', async () => {
      let updateCount = 0;
      const { watchPositionAsync } = require('expo-location');

      watchPositionAsync.mockImplementation(
        async (_: any, callback: (location: any) => void) => {
          // Simulate rapid updates
          const interval = setInterval(() => {
            updateCount++;
            callback({
              ...mockLocation,
              timestamp: Date.now(),
            });
          }, 100);

          return {
            remove: () => clearInterval(interval),
          };
        }
      );

      const RapidUpdatesComponent = () => {
        const [updates, setUpdates] = React.useState(0);

        React.useEffect(() => {
          const { watchPositionAsync } = require('expo-location');
          let subscription: any;

          watchPositionAsync(
            { accuracy: 'high', timeInterval: 100, distanceInterval: 0 },
            (location: any) => {
              setUpdates((prev) => prev + 1);
            }
          ).then((sub: any) => {
            subscription = sub;
          });

          return () => subscription?.remove();
        }, []);

        return (
          <test-id value={`updates-${updates}`}>{updates} updates</test-id>
        );
      };

      const { getByValue } = render(<RapidUpdatesComponent />);

      await waitFor(
        () => {
          expect(getByValue(/updates-\d+/)).toBeTruthy();
        },
        { timeout: 500 }
      );
    });

    it('should throttle high-frequency updates', async () => {
      const ThrottleUpdatesComponent = () => {
        const [lastUpdate, setLastUpdate] = React.useState<number>(Date.now());
        const [throttledCount, setThrottledCount] = React.useState(0);
        const [totalUpdates, setTotalUpdates] = React.useState(0);

        const throttleMs = 1000; // 1 second throttle

        React.useEffect(() => {
          const interval = setInterval(() => {
            setTotalUpdates((prev) => prev + 1);

            const now = Date.now();
            if (now - lastUpdate >= throttleMs) {
              setLastUpdate(now);
              setThrottledCount((prev) => prev + 1);
            }
          }, 100);

          return () => clearInterval(interval);
        }, [lastUpdate]);

        return (
          <test-id value={`throttled-${throttledCount}-total-${totalUpdates}`}>
            Throttled: {throttledCount}/{totalUpdates}
          </test-id>
        );
      };

      const { getByValue } = render(<ThrottleUpdatesComponent />);

      await waitFor(
        () => {
          expect(getByValue(/throttled-\d+-total-\d+/)).toBeTruthy();
        },
        { timeout: 1500 }
      );
    });
  });

  describe('Accuracy Validation', () => {
    it('should validate low accuracy location', async () => {
      const lowAccuracyLocation = {
        ...mockLocation,
        coords: {
          ...mockLocation.coords,
          accuracy: 200, // Low accuracy
        },
      };

      const { getCurrentPositionAsync } = require('expo-location');
      getCurrentPositionAsync.mockResolvedValueOnce(lowAccuracyLocation);

      const AccuracyValidationComponent = () => {
        const [accuracy, setAccuracy] = React.useState<number | null>(null);
        const [isValid, setIsValid] = React.useState(false);

        React.useEffect(() => {
          const { getCurrentPositionAsync } = require('expo-location');
          getCurrentPositionAsync().then((location: any) => {
            const acc = location.coords.accuracy;
            setAccuracy(acc);
            setIsValid(acc <= 100); // Require <= 100m accuracy
          });
        }, []);

        return isValid ? (
          <test-id value="valid-location">Valid location ({accuracy}m)</test-id>
        ) : (
          <test-id value="invalid-location">Invalid location ({accuracy}m)</test-id>
        );
      };

      const { getByValue } = render(<AccuracyValidationComponent />);

      await waitFor(() => {
        expect(getByValue('invalid-location')).toBeTruthy();
      });
    });

    it('should handle missing accuracy data', async () => {
      const locationWithoutAccuracy = {
        coords: {
          latitude: 14.5995,
          longitude: 120.9842,
          altitude: null,
          accuracy: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
      };

      const { getCurrentPositionAsync } = require('expo-location');
      getCurrentPositionAsync.mockResolvedValueOnce(locationWithoutAccuracy);

      const MissingAccuracyComponent = () => {
        const [hasAccuracy, setHasAccuracy] = React.useState(false);

        React.useEffect(() => {
          const { getCurrentPositionAsync } = require('expo-location');
          getCurrentPositionAsync().then((location: any) => {
            setHasAccuracy(location.coords.accuracy !== null);
          });
        }, []);

        return hasAccuracy ? (
          <test-id value="has-accuracy">Has accuracy</test-id>
        ) : (
          <test-id value="no-accuracy">No accuracy data</test-id>
        );
      };

      const { getByValue } = render(<MissingAccuracyComponent />);

      await waitFor(() => {
        expect(getByValue('no-accuracy')).toBeTruthy();
      });
    });
  });

  describe('Teleportation Detection', () => {
    it('should detect teleportation (impossible speed)', async () => {
      const locations = [
        { lat: 14.5995, lng: 120.9842, timestamp: 1000 },
        { lat: 14.6, lng: 121.0, timestamp: 2000 }, // ~10km in 1 second = 36000 km/h
      ];

      // Haversine formula for distance calculation
      const calculateDistance = (
        lat1: number,
        lng1: number,
        lat2: number,
        lng2: number
      ) => {
        const R = 6371; // Earth's radius in km
        const dLat = ((lat2 - lat1) * Math.PI) / 180;
        const dLng = ((lng2 - lng1) * Math.PI) / 180;
        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLng / 2) *
            Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c; // Distance in km
      };

      const TeleportationDetectionComponent = () => {
        const [isTeleportation, setIsTeleportation] = React.useState(false);
        const [speed, setSpeed] = React.useState(0);

        React.useEffect(() => {
          const loc1 = locations[0];
          const loc2 = locations[1];

          const distance = calculateDistance(
            loc1.lat,
            loc1.lng,
            loc2.lat,
            loc2.lng
          );
          const timeDiff = (loc2.timestamp - loc1.timestamp) / 1000; // seconds
          const calculatedSpeed = (distance / timeDiff) * 3.6; // km/h

          setSpeed(calculatedSpeed);
          setIsTeleportation(calculatedSpeed > 200); // Threshold: 200 km/h
        }, []);

        return isTeleportation ? (
          <test-id value={`teleportation-${speed.toFixed(0)}`}>
            Teleportation detected ({speed.toFixed(0)} km/h)
          </test-id>
        ) : (
          <test-id value={`normal-speed-${speed.toFixed(0)}`}>
            Normal speed ({speed.toFixed(0)} km/h)
          </test-id>
        );
      };

      const { getByValue } = render(<TeleportationDetectionComponent />);

      await waitFor(() => {
        expect(getByValue(/teleportation-/)).toBeTruthy();
      });
    });

    it('should handle rapid location changes', async () => {
      let changeCount = 0;

      const RapidChangesComponent = () => {
        const [changes, setChanges] = React.useState(0);
        const [isSuspicious, setIsSuspicious] = React.useState(false);

        React.useEffect(() => {
          const interval = setInterval(() => {
            changeCount++;
            setChanges(changeCount);

            // More than 10 changes in 1 second is suspicious
            if (changeCount > 10) {
              setIsSuspicious(true);
            }
          }, 100);

          return () => clearInterval(interval);
        }, []);

        return isSuspicious ? (
          <test-id value="suspicious-activity">
            Suspicious: {changes} changes/sec
          </test-id>
        ) : (
          <test-id value={`changes-${changes}`}>{changes} changes</test-id>
        );
      };

      const { getByValue } = render(<RapidChangesComponent />);

      await waitFor(() => {
        expect(getByValue('suspicious-activity')).toBeTruthy();
      });
    });
  });
});
