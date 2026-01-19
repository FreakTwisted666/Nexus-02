import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, Dimensions, Platform } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, Region, AnimatedRegion } from 'react-native-maps';
import { DriverPin } from './DriverPin';

// Default region (e.g., San Francisco for demo)
const DEFAULT_REGION = {
  latitude: 37.7749,
  longitude: -122.4194,
  latitudeDelta: 0.0922,
  longitudeDelta: 0.0421,
};

export interface DriverLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  status: 'on_route' | 'en_route_to_pickup' | 'delayed' | 'offline' | 'active' | 'idle';
  heading?: number;
  lastUpdated?: number;
}

interface NavigationMapProps {
  drivers?: DriverLocation[];
  initialRegion?: Region;
  onRegionChange?: (region: Region) => void;
  onDriverPress?: (driverId: string) => void;
  showUserLocation?: boolean;
}

export const NavigationMap: React.FC<NavigationMapProps> = ({
  drivers = [],
  initialRegion = DEFAULT_REGION,
  onRegionChange,
  onDriverPress,
  showUserLocation = true,
}) => {
  const mapRef = useRef<MapView>(null);

  // Fit to coordinates when drivers list changes
  useEffect(() => {
    if (drivers.length > 0 && mapRef.current) {
      const coordinates = drivers.map(d => ({
        latitude: d.latitude,
        longitude: d.longitude,
      }));
      
      mapRef.current.fitToCoordinates(coordinates, {
        edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
        animated: true,
      });
    }
  }, [drivers]);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  return (
    <View className="flex-1 w-full h-full bg-gray-100 rounded-xl overflow-hidden shadow-md">
      <MapView
        ref={mapRef}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        style={styles.map}
        initialRegion={initialRegion}
        showsUserLocation={showUserLocation}
        showsMyLocationButton={true}
        showsCompass={true}
        onRegionChangeComplete={onRegionChange}
      >
        {drivers.map(driver => (
          <Marker
            key={driver.id}
            coordinate={{
              latitude: driver.latitude,
              longitude: driver.longitude,
            }}
            onPress={() => onDriverPress?.(driver.id)}
            anchor={{ x: 0.5, y: 0.5 }} // Center the marker
          >
            <DriverPin
              initials={getInitials(driver.name)}
              status={driver.status}
              heading={driver.heading}
              isActive={driver.status === 'active' || driver.status === 'on_route'}
              // isStale logic could be added here based on lastUpdated
            />
          </Marker>
        ))}
      </MapView>
    </View>
  );
};

const styles = StyleSheet.create({
  map: {
    width: '100%',
    height: '100%',
  },
});

export default NavigationMap;
