/**
 * NEXUS Driver App - POD (Proof of Delivery) Capture Screen
 *
 * Features:
 * - Photo capture with camera integration
 * - Signature capture with canvas
 * - Geofence validation (warns if >100m from target)
 * - Delivery details form (receiver name, notes)
 * - Offline support with queuing
 * - Validation before submission
 *
 * @module src/screens/PODCaptureScreen
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraType, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import * as Network from 'expo-network';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CheckCircle,
  AlertTriangle,
  MapPin,
  Package,
  Clock,
  Upload,
  WifiOff,
} from 'lucide-react-native';
import { OfflineStorageService } from '../services/offlineStorage';
import { checkNetworkStatus } from '../services/gps/backgroundTracking';
import type { Shipment, PODData, DeliveryCoordinates, QueuedAction } from '../types';
import { PODCameraModal } from './pod/PODCameraModal';
import { PODPhotoSection } from './pod/PODPhotoSection';
import { PODSignatureSection } from './pod/PODSignatureSection';
import { PODValidationChecklist } from './pod/PODValidationChecklist';
import { GeofenceWarning } from '../components/GeofenceWarning';
import { calculateDistance, formatDistance } from '../utils/locationUtils';

// Constants
const GEOFENCE_RADIUS = 100; // meters
const SIGNATURE_STORAGE_KEY = 'nexus_pending_pods';

// Type definitions
interface PODCaptureScreenProps {
  route?: {
    params?: {
      shipmentId?: string;
      shipment?: Shipment;
    };
  };
  navigation?: any;
}

/**
 * POD Capture Screen Component
 *
 * @param route - Navigation route params
 * @param navigation - Navigation prop
 * @returns JSX component
 */
export default function PODCaptureScreen({ route, navigation }: PODCaptureScreenProps) {
  // Shipment data
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Photo state
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const cameraRef = useRef<any>(null);

  // Signature state
  const [hasSignature, setHasSignature] = useState<boolean>(false);
  const [signatureData, setSignatureData] = useState<string | null>(null);

  // Form state
  const [receiverName, setReceiverName] = useState<string>('');
  const [deliveryNotes, setDeliveryNotes] = useState<string>('');
  const [packageCondition, setPackageCondition] = useState<'good' | 'damaged'>('good');

  // GPS & Geofence state
  const [currentLocation, setCurrentLocation] = useState<DeliveryCoordinates | null>(null);
  const [distanceFromTarget, setDistanceFromTarget] = useState<number>(0);
  const [withinGeofence, setWithinGeofence] = useState<boolean>(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [hasConfirmedGeofence, setHasConfirmedGeofence] = useState<boolean>(false);

  // Network & Submission state
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  /**
   * Initialize screen
   */
  useEffect(() => {
    initializeScreen();
  }, []);

  /**
   * Initialize screen with shipment data and GPS
   */
  const initializeScreen = async () => {
    setIsLoading(true);

    try {
      // Get shipment from route params or cached data
      const shipmentData = route?.params?.shipment;
      if (!shipmentData) {
        Alert.alert('Error', 'No shipment data provided');
        navigation?.goBack();
        return;
      }

      setShipment(shipmentData);

      // Check network status
      await refreshNetworkStatus();

      // Get current GPS location
      await getCurrentGPSLocation();

      setIsLoading(false);
    } catch (error) {
      console.error('Failed to initialize screen:', error);
      Alert.alert('Error', 'Failed to load shipment data');
      setIsLoading(false);
    }
  };

  /**
   * Check network status
   */
  const refreshNetworkStatus = async () => {
    const isOnline = await checkNetworkStatus();
    setIsOnline(isOnline);
  };

  /**
   * Get current GPS location and validate geofence
   */
  const getCurrentGPSLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== Location.PermissionStatus.GRANTED) {
        Alert.alert(
          'Permission Required',
          'Location permission is required for delivery verification'
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.BestForNavigation,
      });

      const coords: DeliveryCoordinates = {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      };

      setCurrentLocation(coords);
      setGpsAccuracy(location.coords.accuracy ?? null);

      // Calculate distance to target
      if (shipment?.deliveryCoordinates) {
        const distance = calculateDistance(
          coords.lat,
          coords.lng,
          shipment.deliveryCoordinates.lat,
          shipment.deliveryCoordinates.lng
        );

        setDistanceFromTarget(distance);
        setWithinGeofence(distance <= GEOFENCE_RADIUS);
      }
    } catch (error) {
      console.error('Failed to get GPS location:', error);
      Alert.alert('GPS Error', 'Failed to get current location');
    }
  };

  /**
   * Camera permission handler
   */
  const handleCameraPermission = async () => {
    if (!cameraPermission?.granted) {
      const permission = await requestCameraPermission();
      return permission?.granted;
    }
    return true;
  };

  /**
   * Open camera
   */
  const openCamera = async () => {
    const hasPermission = await handleCameraPermission();

    if (!hasPermission) {
      Alert.alert(
        'Permission Required',
        'Camera permission is required to capture delivery photos'
      );
      return;
    }

    setIsCameraActive(true);
  };

  /**
   * Capture photo
   */
  const capturePhoto = async () => {
    if (!cameraRef.current) {
      return;
    }

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: false,
      });

      setCapturedPhoto(photo.uri);
      setIsCameraActive(false);
    } catch (error) {
      console.error('Failed to capture photo:', error);
      Alert.alert('Error', 'Failed to capture photo');
    }
  };

  /**
   * Retake photo
   */
  const retakePhoto = () => {
    setCapturedPhoto(null);
    setIsCameraActive(true);
  };

  /**
   * Clear photo
   */
  const clearPhoto = () => {
    setCapturedPhoto(null);
  };

  /**
   * Flip camera
   */
  const flipCamera = () => {
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  };

  /**
   * Handle signature change
   */
  const handleSignatureChange = (hasSig: boolean) => {
    setHasSignature(hasSig);
  };

  /**
   * Handle signature data capture
   */
  const handleSignatureData = (data: string) => {
    setSignatureData(data);
  };

  /**
   * Handle proceed anyway from geofence warning
   */
  const handleProceedAnyway = () => {
    setHasConfirmedGeofence(true);
  };

  /**
   * Handle open navigation from geofence warning
   */
  const handleOpenNavigation = () => {
    if (!shipment?.deliveryCoordinates) {
      return;
    }

    const url = `https://www.google.com/maps/dir/?api=1&destination=${shipment.deliveryCoordinates.lat},${shipment.deliveryCoordinates.lng}`;

    Alert.alert('Open Navigation', 'Open in Google Maps?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Open',
        onPress: () => {
          console.log('Opening navigation:', url);
        },
      },
    ]);
  };

  /**
   * Validate form before submission
   */
  const validateForm = (): boolean => {
    if (!capturedPhoto) {
      Alert.alert('Missing Photo', 'Please capture a delivery photo');
      return false;
    }

    if (!hasSignature) {
      Alert.alert('Missing Signature', 'Please provide a signature');
      return false;
    }

    if (!receiverName.trim()) {
      Alert.alert('Missing Information', 'Please enter the receiver\'s name');
      return false;
    }

    if (!withinGeofence && !hasConfirmedGeofence) {
      Alert.alert(
        'Location Warning',
        `You are ${formatDistance(distanceFromTarget)} away from the delivery location. Please confirm to proceed.`,
        [{ text: 'OK' }]
      );
      return false;
    }

    return true;
  };

  /**
   * Submit POD data
   */
  const submitPOD = async () => {
    if (!validateForm() || !shipment || !currentLocation) {
      return;
    }

    setIsSubmitting(true);

    try {
      const podData: PODData = {
        photoUrl: capturedPhoto!,
        signatureData: signatureData || undefined,
        gpsLocation: currentLocation,
        recipientName: receiverName.trim(),
        deliveryNotes: deliveryNotes.trim() || undefined,
        packageCondition,
        distanceFromTarget,
        withinGeofence,
      };

      if (isOnline) {
        // Submit to backend (mock implementation)
        await submitPODToBackend(shipment._id, podData);
      } else {
        // Queue for offline sync
        await queuePODForSync(shipment._id, podData);
      }

      Alert.alert(
        'Success',
        'Proof of delivery submitted successfully',
        [
          {
            text: 'OK',
            onPress: () => {
              navigation?.goBack();
            },
          },
        ]
      );
    } catch (error) {
      console.error('Failed to submit POD:', error);
      Alert.alert('Error', 'Failed to submit proof of delivery');
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Submit POD to backend (Convex)
   */
  const submitPODToBackend = async (shipmentId: string, podData: PODData) => {
    // Mock implementation - in production, call Convex mutation
    console.log('Submitting POD to backend:', { shipmentId, podData });

    // Example:
    // await convexClient.mutation('shipments:completeDelivery', {
    //   shipmentId,
    //   podData,
    // });
  };

  /**
   * Queue POD for offline sync
   */
  const queuePODForSync = async (shipmentId: string, podData: PODData) => {
    try {
      // Store POD data in AsyncStorage
      const pendingPODs = await AsyncStorage.getItem(SIGNATURE_STORAGE_KEY);
      const pods = pendingPODs ? JSON.parse(pendingPODs) : [];

      pods.push({
        shipmentId,
        podData,
        timestamp: Date.now(),
      });

      await AsyncStorage.setItem(SIGNATURE_STORAGE_KEY, JSON.stringify(pods));

      // Also queue as action
      const action: QueuedAction = {
        type: 'submit_pod',
        shipmentId,
        timestamp: Date.now(),
        data: podData,
      };

      await OfflineStorageService.queueAction(action);

      Alert.alert(
        'Offline Mode',
        'POD queued for sync when connection is restored'
      );
    } catch (error) {
      console.error('Failed to queue POD:', error);
      throw error;
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-slate-50 justify-center items-center" testID="pod-loading-screen">
        <ActivityIndicator size="large" color="#0EA5E9" testID="loading-spinner" />
        <Text className="text-slate-600 mt-4 font-medium" testID="loading-text">Loading...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50" testID="pod-screen">
      <ScrollView className="flex-1 px-4 py-6" testID="pod-scroll">
        {/* Offline Indicator */}
        {!isOnline && (
          <View className="bg-warning/20 p-3 rounded-2xl flex-row items-center mb-4 border border-warning/30" testID="offline-indicator">
            <WifiOff size={18} color="#F59E0B" />
            <Text className="text-warning font-medium ml-2 flex-1 text-sm">
              Offline Mode - POD will sync when connected
            </Text>
          </View>
        )}

        {/* Header */}
        <View className="bg-slate-900 p-5 rounded-3xl mb-6 shadow-lg" testID="pod-header">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-white text-xl font-bold">Proof of Delivery</Text>
            <View className="bg-primary px-3 py-1 rounded-full">
              <Text className="text-white text-[10px] font-bold uppercase">
                {isOnline ? 'Online' : 'Offline'}
              </Text>
            </View>
          </View>

          {shipment && (
            <>
              <View className="flex-row items-center mb-3">
                <Package size={20} color="#0EA5E9" />
                <Text className="text-white font-semibold ml-3">{shipment.trackingNumber}</Text>
              </View>

              <View className="flex-row items-center mb-3">
                <MapPin size={20} color="#10B981" />
                <Text className="text-slate-300 ml-3 flex-1">{shipment.deliveryAddress}</Text>
              </View>

              <View className="flex-row items-center">
                <Clock size={20} color="#F59E0B" />
                <Text className="text-slate-300 ml-3">
                  {new Date().toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true,
                  })}
                </Text>
              </View>
            </>
          )}
        </View>

        {/* GPS Status Card */}
        <View
          className={`p-4 rounded-2xl mb-6 border ${
            withinGeofence
              ? 'bg-secondary/10 border-secondary/20'
              : 'bg-warning/10 border-warning/20'
          }`}
        >
          <View className="flex-row items-center mb-2">
            {withinGeofence ? (
              <CheckCircle size={20} color="#10B981" />
            ) : (
              <AlertTriangle size={20} color="#F59E0B" />
            )}
            <Text className="font-bold ml-2 flex-1">
              {withinGeofence ? 'Within Delivery Zone' : 'Outside Delivery Zone'}
            </Text>
          </View>
          <Text className="text-slate-600 text-sm">
            Distance from target: {formatDistance(distanceFromTarget)}
          </Text>
          {gpsAccuracy && (
            <Text className="text-slate-500 text-xs mt-1">
              GPS Accuracy: ±{Math.round(gpsAccuracy)}m
            </Text>
          )}
        </View>

        {/* Geofence Warning - shows when outside geofence */}
        {currentLocation && shipment?.deliveryCoordinates && (
          <GeofenceWarning
            currentLocation={currentLocation}
            targetLocation={shipment.deliveryCoordinates}
            geofenceRadius={GEOFENCE_RADIUS}
            onProceedAnyway={handleProceedAnyway}
            onGoToLocation={handleOpenNavigation}
          />
        )}

        <PODPhotoSection
          capturedPhoto={capturedPhoto}
          onOpenCamera={openCamera}
          onRetake={retakePhoto}
          onRemove={clearPhoto}
          helperText={`Required - Must be within ${GEOFENCE_RADIUS}m`}
        />

        <PODSignatureSection
          onSignatureChange={handleSignatureChange}
          onSignatureData={handleSignatureData}
          penColor="#000000"
          penWidth={3}
          height={160}
        />

        {/* Delivery Details Form */}
        <View className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 mb-6">
          <Text className="text-slate-900 text-lg font-bold mb-4">Delivery Details</Text>

          {/* Receiver Name */}
          <View className="mb-4">
            <Text className="text-slate-700 font-medium mb-2">Receiver Name *</Text>
            <TextInput
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900"
              placeholder="Enter receiver's full name"
              value={receiverName}
              onChangeText={setReceiverName}
              autoCapitalize="words"
            />
          </View>

          {/* Package Condition */}
          <View className="mb-4">
            <Text className="text-slate-700 font-medium mb-2">Package Condition</Text>
            <View className="flex-row space-x-2">
              <TouchableOpacity
                className={`flex-1 py-3 rounded-xl items-center border-2 ${
                  packageCondition === 'good'
                    ? 'bg-secondary/10 border-secondary'
                    : 'bg-slate-50 border-slate-200'
                }`}
                onPress={() => setPackageCondition('good')}
              >
                <CheckCircle
                  size={20}
                  color={packageCondition === 'good' ? '#10B981' : '#94a3b8'}
                />
                <Text
                  className={`font-medium mt-1 ${
                    packageCondition === 'good' ? 'text-secondary' : 'text-slate-500'
                  }`}
                >
                  Good
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                className={`flex-1 py-3 rounded-xl items-center border-2 ${
                  packageCondition === 'damaged'
                    ? 'bg-danger/10 border-danger'
                    : 'bg-slate-50 border-slate-200'
                }`}
                onPress={() => setPackageCondition('damaged')}
              >
                <AlertTriangle
                  size={20}
                  color={packageCondition === 'damaged' ? '#EF4444' : '#94a3b8'}
                />
                <Text
                  className={`font-medium mt-1 ${
                    packageCondition === 'damaged' ? 'text-danger' : 'text-slate-500'
                  }`}
                >
                  Damaged
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Delivery Notes */}
          <View>
            <Text className="text-slate-700 font-medium mb-2">Delivery Notes (Optional)</Text>
            <TextInput
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 min-h-[80px]"
              placeholder="Any additional notes..."
              value={deliveryNotes}
              onChangeText={setDeliveryNotes}
              multiline
              textAlignVertical="top"
            />
          </View>
        </View>

        <PODValidationChecklist
          hasPhoto={Boolean(capturedPhoto)}
          hasSignature={hasSignature}
          receiverName={receiverName}
          withinGeofence={withinGeofence}
          geofenceDetail={formatDistance(distanceFromTarget)}
        />

        {/* Submit Button */}
        <TouchableOpacity
          className={`py-5 rounded-3xl items-center shadow-lg ${
            isSubmitting
              ? 'bg-slate-400'
              : capturedPhoto && hasSignature && receiverName.trim() && withinGeofence
              ? 'bg-secondary'
              : 'bg-slate-400'
          }`}
          onPress={submitPOD}
          disabled={isSubmitting}
          testID="submit-pod-button"
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <>
              <Upload size={20} color="white" />
              <Text className="text-white text-lg font-bold ml-2">
                {isOnline ? 'Submit Proof of Delivery' : 'Queue for Sync'}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {!isOnline && (
          <Text className="text-center text-slate-500 text-sm mt-3">
            Will sync automatically when connected
          </Text>
        )}
      </ScrollView>

      <PODCameraModal
        visible={isCameraActive}
        onClose={() => setIsCameraActive(false)}
        facing={facing}
        onFlip={flipCamera}
        onCapture={capturePhoto}
        canCapture={!isSubmitting}
        withinGeofence={withinGeofence}
        cameraPermissionGranted={cameraPermission?.granted}
        onRequestPermission={() => requestCameraPermission()}
        cameraRef={cameraRef}
      />
    </SafeAreaView>
  );
}
