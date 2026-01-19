/**
 * NEXUS Manager App - LiveMapScreen
 *
 * Real-time driver tracking map with animated pins, route overlays,
 * and driver details bottom sheet.
 *
 * Features:
 * - Mapbox/Google Maps integration centered on Manila
 * - Custom driver pins with status-based coloring
 * - Pulse animation for active drivers
 * - Route overlays with progress indicators
 * - Driver card bottom sheet with details
 * - Real-time GPS updates every 10 seconds
 * - Smooth pin animations
 * - Expiry indicator for stale GPS data
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useConvex } from 'convex/react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';
import MapView, {
  Marker,
  Polyline,
  PROVIDER_GOOGLE,
  Region,
  LatLng,
} from 'react-native-maps';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import {
  Navigation,
  Phone,
  MessageCircle,
  ZoomIn,
  ZoomOut,
  Crosshair,
  Filter,
  Layers,
  Clock,
  MapPin,
  Package,
} from 'lucide-react-native';
import DriverPin, { getStatusColor, isGPSStale } from '../components/DriverPin';
import type { Id } from '../../../../convex/_generated/dataModel';
import { api } from '../../../../convex/_generated/api';

// ============================================================================
// Navigation Types
// ============================================================================

type ManagerStackParamList = {
  Dashboard: undefined;
  LiveMap: undefined;
  ExceptionCenter: undefined;
  AICommand: { driverId?: string; driverName?: string; initialMessage?: string } | undefined;
  ShipmentList: undefined;
  ShipmentNew: undefined;
  Settings: undefined;
  AuditLogViewer: undefined;
};

type LiveMapNavigationProp = NativeStackNavigationProp<ManagerStackParamList, 'LiveMap'>;

// ============================================================================
// Driver Types
// ============================================================================

type DriverStatus = 'on_route' | 'en_route_to_pickup' | 'delayed' | 'offline' | 'active' | 'idle';

interface DriverLocation {
  _id: string;
  driverId: string;
  name: string;
  phone: string;
  initials: string;
  status: DriverStatus;
  currentLocation: {
    lat: number;
    lng: number;
    timestamp: number;
    accuracy: number;
  };
  speed?: number;
  heading?: number;
  nextDelivery?: {
    address: string;
    customerName: string;
    estimatedArrival: number;
  };
  route?: {
    coordinates: LatLng[];
    progress: number;
  };
}

interface DriverCardProps {
  driver: DriverLocation | null;
  visible: boolean;
  onClose: () => void;
  onCall: (phone: string) => void;
  onMessage: (driver: DriverLocation) => void;
}

const MANILA_CENTER: LatLng = {
  latitude: 14.5995,
  longitude: 120.9842,
};

const STALE_GPS_THRESHOLD = 5 * 60 * 1000; // 5 minutes

const LiveMapScreen = () => {
  const navigation = useNavigation<LiveMapNavigationProp>();
  const mapRef = useRef<MapView>(null);
  const convex = useConvex();
  const companyId = 'comp_demo123' as unknown as Id<'companies'>;
  const [region, setRegion] = useState<Region>({
    latitude: MANILA_CENTER.latitude,
    longitude: MANILA_CENTER.longitude,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });
  const [drivers, setDrivers] = useState<DriverLocation[]>([]);
  const [selectedDriver, setSelectedDriver] = useState<DriverLocation | null>(null);
  const [showTraffic, setShowTraffic] = useState(false);
  const [statusFilter, setStatusFilter] = useState<DriverStatus | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulse animation for active drivers
  useEffect(() => {
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.3,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    pulseAnimation.start();
    return () => pulseAnimation.stop();
  }, []);

  // Fetch driver locations from Convex
  // NOTE: Connected to Convex query: drivers:listWithGPS (default export)
  const fetchDriverLocations = useCallback(async () => {
    try {
      setLoading(true);
      const raw = await convex.query(api.drivers.getActiveDrivers, {
        companyId,
        status: statusFilter === 'all' ? undefined : statusFilter,
      });

      type DriverWithGPS = {
        _id: string;
        name: string;
        phone: string;
        status: DriverStatus;
        currentLocation?: {
          lat: number;
          lng: number;
          timestamp: number;
          accuracy: number;
          speed?: number;
          heading?: number;
        };
      };

      const driversWithGPS: DriverWithGPS[] = Array.isArray(raw)
        ? (raw as unknown as DriverWithGPS[])
        : [];

      const mappedDrivers: DriverLocation[] = driversWithGPS
        .filter((driver) => !!driver.currentLocation)
        .map((driver) => {
          const initials = driver.name
            .split(' ')
            .filter(Boolean)
            .map((part) => part[0]?.toUpperCase())
            .join('')
            .slice(0, 2);

          return {
            _id: driver._id,
            driverId: driver._id,
            name: driver.name,
            phone: driver.phone,
            initials,
            status: driver.status,
            currentLocation: driver.currentLocation!,
            speed: driver.currentLocation?.speed,
            heading: driver.currentLocation?.heading,
          };
        });

      setDrivers(mappedDrivers);
    } catch (error) {
      console.error('Error fetching driver locations:', error);
      Alert.alert('Error', 'Failed to load driver locations');
    } finally {
      setLoading(false);
    }
  }, [companyId, convex, statusFilter]);

  // Initial load and periodic updates
  useEffect(() => {
    fetchDriverLocations();
    const interval = setInterval(fetchDriverLocations, 10000); // Update every 10 seconds
    return () => clearInterval(interval);
  }, [fetchDriverLocations]);

  // Map controls
  const handleZoomIn = () => {
    setRegion((prev) => ({
      ...prev,
      latitudeDelta: prev.latitudeDelta * 0.7,
      longitudeDelta: prev.longitudeDelta * 0.7,
    }));
  };

  const handleZoomOut = () => {
    setRegion((prev) => ({
      ...prev,
      latitudeDelta: prev.latitudeDelta * 1.3,
      longitudeDelta: prev.longitudeDelta * 1.3,
    }));
  };

  const handleRecenter = () => {
    if (drivers.length === 0) return;

    // Calculate bounding box of all drivers
    const lats = drivers.map((d) => d.currentLocation.lat);
    const lngs = drivers.map((d) => d.currentLocation.lng);

    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const midLat = (minLat + maxLat) / 2;
    const midLng = (minLng + maxLng) / 2;
    const latDelta = (maxLat - minLat) * 1.5 || 0.0922;
    const lngDelta = (maxLng - minLng) * 1.5 || 0.0421;

    setRegion({
      latitude: midLat,
      longitude: midLng,
      latitudeDelta: Math.max(latDelta, 0.01),
      longitudeDelta: Math.max(lngDelta, 0.01),
    });

    mapRef.current?.animateToRegion({
      latitude: midLat,
      longitude: midLng,
      latitudeDelta: Math.max(latDelta, 0.01),
      longitudeDelta: Math.max(lngDelta, 0.01),
    }, 500);
  };

  const handleCallDriver = useCallback(async (phone: string) => {
    try {
      // Show confirmation alert before dialing
      Alert.alert(
        'Call Driver',
        `Do you want to call ${phone}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Call',
            style: 'default',
            onPress: async () => {
              try {
                const supported = await Linking.canOpenURL(`tel:${phone}`);
                if (supported) {
                  await Linking.openURL(`tel:${phone}`);
                } else {
                  Alert.alert('Error', 'Phone calls are not supported on this device');
                }
              } catch (error) {
                console.error('Error initiating phone call:', error);
                Alert.alert('Error', 'Unable to make phone call');
              }
            },
          },
        ],
        { cancelable: true }
      );
    } catch (error) {
      console.error('Error showing call confirmation:', error);
    }
  }, []);

  const handleMessageDriver = useCallback(
    (driver: DriverLocation) => {
      // Navigate to AI Command screen with driver context
      // The AI assistant can be asked to draft a message or provide context about the driver
      navigation.navigate('AICommand', {
        driverId: driver.driverId,
        driverName: driver.name,
        initialMessage: `Help me draft a message to ${driver.name}. They are currently ${driver.status.replace('_', ' ')}.`,
      });
    },
    [navigation]
  );

  const filteredDrivers = drivers.filter((driver) => {
    if (statusFilter === 'all') return true;
    return driver.status === statusFilter;
  });

  const DriverCard = ({ driver, visible, onClose, onCall, onMessage }: DriverCardProps) => {
    if (!driver || !visible) return null;

    const timeSinceUpdate = Date.now() - driver.currentLocation.timestamp;
    const isStale = timeSinceUpdate > STALE_GPS_THRESHOLD;

    return (
      <View style={styles.driverCard}>
        <View style={styles.driverCardHeader}>
          <View style={styles.driverInfo}>
            <View style={[styles.initialsBadge, { backgroundColor: getStatusColor(driver.status) }]}>
              <Text style={styles.initialsText}>{driver.initials}</Text>
            </View>
            <View style={styles.driverDetails}>
              <Text style={styles.driverName}>{driver.name}</Text>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, { backgroundColor: getStatusColor(driver.status) }]} />
                <Text style={styles.statusText}>
                  {driver.status.replace('_', ' ').toUpperCase()}
                </Text>
                {isStale && (
                  <View style={styles.staleBadge}>
                    <Clock size={12} color="#EF4444" />
                    <Text style={styles.staleText}>
                      {Math.floor(timeSinceUpdate / 60000)}m ago
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.driverCardBody}>
          {/* Location */}
          <View style={styles.infoRow}>
            <MapPin size={16} color="#6B7280" />
            <Text style={styles.infoText} numberOfLines={1}>
              Current Location: {driver.currentLocation.lat.toFixed(4)}, {driver.currentLocation.lng.toFixed(4)}
            </Text>
          </View>

          {/* Speed and Heading */}
          {driver.speed !== undefined && (
            <View style={styles.infoRow}>
              <Navigation size={16} color="#6B7280" />
              <Text style={styles.infoText}>
                {driver.speed} km/h {driver.heading ? `• Heading: ${driver.heading}°` : ''}
              </Text>
            </View>
          )}

          {/* Next Delivery */}
          {driver.nextDelivery && (
            <View style={styles.nextDeliverySection}>
              <View style={styles.nextDeliveryHeader}>
                <Package size={16} color="#0EA5E9" />
                <Text style={styles.nextDeliveryTitle}>Next Delivery</Text>
              </View>
              <Text style={styles.nextDeliveryAddress}>{driver.nextDelivery.address}</Text>
              <Text style={styles.nextDeliveryCustomer}>{driver.nextDelivery.customerName}</Text>
              <View style={styles.etaSection}>
                <Clock size={14} color="#6B7280" />
                <Text style={styles.etaText}>
                  ETA: {Math.max(0, Math.floor((driver.nextDelivery.estimatedArrival - Date.now()) / 60000))} min
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.callButton]}
            onPress={() => onCall(driver.phone)}
          >
            <Phone size={20} color="white" />
            <Text style={styles.actionButtonText}>Call</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.messageButton]}
            onPress={() => onMessage(driver)}
          >
            <MessageCircle size={20} color="white" />
            <Text style={styles.actionButtonText}>Message</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderDriverPin = (driver: DriverLocation) => {
    const isActive = driver.status === 'on_route' || driver.status === 'active';
    const stale = isGPSStale(driver.currentLocation.timestamp);

    return (
      <Marker
        key={driver._id}
        coordinate={{
          latitude: driver.currentLocation.lat,
          longitude: driver.currentLocation.lng,
        }}
        onPress={() => setSelectedDriver(driver)}
      >
        <DriverPin
          initials={driver.initials}
          status={driver.status}
          isActive={isActive}
          heading={driver.heading}
          isStale={stale}
          pulseAnim={pulseAnim}
        />
      </Marker>
    );
  };

  const renderRouteOverlay = (driver: DriverLocation) => {
    if (!driver.route || driver.route.coordinates.length < 2) return null;

    const progress = driver.route.progress || 0;
    const completedIndex = Math.floor(driver.route.coordinates.length * progress);
    
    // Completed route (green)
    const completedRoute = driver.route.coordinates.slice(0, completedIndex + 1);
    // Remaining route (blue)
    const remainingRoute = driver.route.coordinates.slice(completedIndex);

    return (
      <React.Fragment key={`route-${driver._id}`}>
        {/* Completed portion */}
        {completedRoute.length > 1 && (
          <Polyline
            coordinates={completedRoute}
            strokeColor="#10B981"
            strokeWidth={3}
            lineCap="round"
            lineJoin="round"
          />
        )}
        
        {/* Remaining portion */}
        {remainingRoute.length > 1 && (
          <Polyline
            coordinates={remainingRoute}
            strokeColor="#0EA5E9"
            strokeWidth={3}
            strokeDashpattern={[10, 5]}
            lineCap="round"
            lineJoin="round"
          />
        )}

        {/* Next stop marker */}
        {remainingRoute.length > 0 && (
          <Marker
            coordinate={remainingRoute[0]}
            anchor={{ x: 0.5, y: 0.5 }}
          >
            <View style={styles.nextStopMarker}>
              <View style={styles.nextStopDot} />
              <View style={styles.nextStopRing} />
            </View>
          </Marker>
        )}
      </React.Fragment>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Live Map</Text>
          <Text style={styles.headerSubtitle}>
            {filteredDrivers.length} {filteredDrivers.length === 1 ? 'Driver' : 'Drivers'}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.filterButton, statusFilter !== 'all' && styles.filterButtonActive]}
          onPress={() => {
            const filters: Array<DriverStatus | 'all'> = ['all', 'on_route', 'en_route_to_pickup', 'delayed'];
            const currentIndex = filters.indexOf(statusFilter);
            setStatusFilter(filters[(currentIndex + 1) % filters.length]);
          }}
        >
          <Filter size={18} color={statusFilter !== 'all' ? '#0EA5E9' : '#6B7280'} />
        </TouchableOpacity>
      </View>

      {/* Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={region}
        region={region}
        onRegionChangeComplete={setRegion}
        showsTraffic={showTraffic}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
      >
        {/* Driver markers */}
        {filteredDrivers.map(renderDriverPin)}

        {/* Route overlays */}
        {filteredDrivers.map(renderRouteOverlay)}
      </MapView>

      {/* Map Controls */}
      <View style={styles.mapControls}>
        <TouchableOpacity style={styles.controlButton} onPress={handleZoomIn}>
          <ZoomIn size={20} color="#374151" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.controlButton} onPress={handleZoomOut}>
          <ZoomOut size={20} color="#374151" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.controlButton} onPress={handleRecenter}>
          <Crosshair size={20} color="#374151" />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.controlButton, showTraffic && styles.controlButtonActive]}
          onPress={() => setShowTraffic(!showTraffic)}
        >
          <Layers size={20} color={showTraffic ? '#0EA5E9' : '#374151'} />
        </TouchableOpacity>
      </View>

      {/* Driver Card */}
      <DriverCard
        driver={selectedDriver}
        visible={selectedDriver !== null}
        onClose={() => setSelectedDriver(null)}
        onCall={handleCallDriver}
        onMessage={handleMessageDriver}
      />

      {/* Status Filter Badge */}
      {statusFilter !== 'all' && (
        <View style={styles.filterBadge}>
          <Text style={styles.filterBadgeText}>
            Filter: {statusFilter.replace('_', ' ')}
          </Text>
          <TouchableOpacity onPress={() => setStatusFilter('all')}>
            <Text style={styles.filterBadgeClear}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Loading indicator */}
      {loading && (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading drivers...</Text>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  filterButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  filterButtonActive: {
    backgroundColor: '#DBEAFE',
  },
  map: {
    flex: 1,
  },
  mapControls: {
    position: 'absolute',
    right: 16,
    top: 80,
    gap: 8,
  },
  controlButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  controlButtonActive: {
    backgroundColor: '#DBEAFE',
  },
  nextStopMarker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextStopDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#0EA5E9',
  },
  nextStopRing: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#0EA5E9',
    backgroundColor: 'transparent',
  },
  driverCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  driverCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  initialsBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  initialsText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  driverDetails: {
    flex: 1,
  },
  driverName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    letterSpacing: 0.5,
  },
  staleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  staleText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#EF4444',
  },
  closeButton: {
    padding: 4,
  },
  closeButtonText: {
    fontSize: 20,
    color: '#9CA3AF',
    fontWeight: '300',
  },
  driverCardBody: {
    marginBottom: 16,
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#4B5563',
    flex: 1,
  },
  nextDeliverySection: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  nextDeliveryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nextDeliveryTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  nextDeliveryAddress: {
    fontSize: 14,
    color: '#111827',
  },
  nextDeliveryCustomer: {
    fontSize: 13,
    color: '#6B7280',
  },
  etaSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  etaText: {
    fontSize: 13,
    color: '#0EA5E9',
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  callButton: {
    backgroundColor: '#10B981',
  },
  messageButton: {
    backgroundColor: '#0EA5E9',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '600',
  },
  filterBadge: {
    position: 'absolute',
    top: 80,
    left: 16,
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  filterBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  filterBadgeClear: {
    fontSize: 14,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  loadingContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -50 }, { translateY: -50 }],
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
});

export default LiveMapScreen;
