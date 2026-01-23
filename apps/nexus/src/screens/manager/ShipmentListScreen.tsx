/**
 * NEXUS Manager App - Shipment List Screen
 *
 * Purpose:
 * View and manage shipments with manual dispatch capabilities.
 * Allows managers to filter by status and assign drivers via long-press.
 *
 * Features:
 * - Long-press on pending shipment opens driver assignment modal
 * - Filter shipments by status (all, pending, assigned)
 * - Search by tracking number or customer name
 */

import React, { useState } from 'react';
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    TextInput,
    StyleSheet,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useMutation } from 'convex/react';
import {
    Package,
    Search,
    Filter,
    UserPlus,
    MapPin,
    Plus,
} from 'lucide-react-native';
import DriverAssignmentModal, {
    type Shipment as ModalShipment,
} from '../components/DriverAssignmentModal';
import { useCompany } from '../hooks/useCompany';
import type { Id } from '../../../convex/_generated/dataModel';
import { api } from '../../../convex/_generated/api';

// ============================================================================
// Types
// ============================================================================

type ManagerStackParamList = {
  Dashboard: undefined;
  LiveMap: undefined;
  ExceptionCenter: undefined;
  AICommand: undefined;
  ShipmentList: undefined;
  ShipmentNew: undefined;
  Settings: undefined;
  AuditLogViewer: undefined;
};

type ShipmentStatus = 'pending' | 'assigned' | 'in_transit' | 'delivered' | 'failed';

interface Shipment {
    _id: Id<'shipments'>;
    id: string;
    trackingNumber: string;
    customerName: string;
    address: string;
    status: ShipmentStatus;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    timestamp: string;
    driverId?: Id<'drivers'>;
}

// ============================================================================
// Mock Data
// ============================================================================

const MOCK_SHIPMENTS: Shipment[] = [
    {
        _id: 'shipment_1' as Id<'shipments'>,
        id: '1',
        trackingNumber: 'NXS-8821',
        customerName: 'Acme Corp Logistics',
        address: '123 Enterprise Blvd, BGC, Taguig',
        status: 'pending',
        priority: 'urgent',
        timestamp: '10:30 AM',
    },
    {
        _id: 'shipment_2' as Id<'shipments'>,
        id: '2',
        trackingNumber: 'NXS-9932',
        customerName: 'Juan Dela Cruz',
        address: '45 Mahogany St, Forbes Park, Makati',
        status: 'pending',
        priority: 'high',
        timestamp: '11:15 AM',
    },
    {
        _id: 'shipment_3' as Id<'shipments'>,
        id: '3',
        trackingNumber: 'NXS-7743',
        customerName: 'Maria Santos',
        address: 'Unit 402, Vertis North, Quezon City',
        status: 'assigned',
        priority: 'medium',
        timestamp: '09:45 AM',
        driverId: 'driver_1' as Id<'drivers'>,
    },
    {
        _id: 'shipment_4' as Id<'shipments'>,
        id: '4',
        trackingNumber: 'NXS-5564',
        customerName: 'Lazada Hub',
        address: 'Warehouse A, Pasig City',
        status: 'in_transit',
        priority: 'low',
        timestamp: '08:00 AM',
        driverId: 'driver_2' as Id<'drivers'>,
    },
];

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Returns Tailwind classes for shipment status styling
 * NOTE: Similar to DeliveryCard status colors but for ShipmentStatus type
 */
function getShipmentStatusColors(status: ShipmentStatus): { bg: string; text: string } {
    switch (status) {
        case 'pending':
            return { bg: 'bg-yellow-100', text: 'text-yellow-800' };
        case 'assigned':
            return { bg: 'bg-blue-100', text: 'text-blue-800' };
        case 'in_transit':
            return { bg: 'bg-purple-100', text: 'text-purple-800' };
        case 'delivered':
            return { bg: 'bg-green-100', text: 'text-green-800' };
        case 'failed':
            return { bg: 'bg-red-100', text: 'text-red-800' };
        default:
            return { bg: 'bg-slate-100', text: 'text-slate-800' };
    }
}

function getPriorityBadge(priority: Shipment['priority']) {
    if (priority === 'urgent') {
        return <View className="bg-red-500 w-2 h-2 rounded-full absolute top-3 right-3" />;
    }
    return null;
}

// ============================================================================
// Components
// ============================================================================

interface ShipmentCardProps {
    item: Shipment;
    onLongPress: () => void;
}

const ShipmentCard = ({ item, onLongPress }: ShipmentCardProps) => {
    const colors = getShipmentStatusColors(item.status);
    const canAssign = item.status === 'pending';

    return (
        <TouchableOpacity
            className="bg-white p-4 rounded-xl border border-slate-100 mb-3 active:bg-slate-50"
            onLongPress={onLongPress}
            delayLongPress={300}
        >
            {getPriorityBadge(item.priority)}

            <View className="flex-row justify-between items-start mb-2">
                <View className="flex-row items-center flex-1">
                    <View className="bg-slate-100 p-2 rounded-lg mr-3">
                        <Package size={20} color="#475569" />
                    </View>
                    <View className="flex-1">
                        <Text className="text-slate-900 font-bold text-base">{item.trackingNumber}</Text>
                        <Text className="text-slate-500 text-xs">{item.timestamp}</Text>
                    </View>
                </View>
                <View className={`px-2 py-1 rounded-md ${colors.bg}`}>
                    <Text className={`text-xs font-semibold capitalize ${colors.text}`}>
                        {item.status.replace('_', ' ')}
                    </Text>
                </View>
            </View>

            <View className="ml-11">
                <Text className="text-slate-900 font-medium mb-1">{item.customerName}</Text>
                <View className="flex-row items-center">
                    <MapPin size={12} color="#94a3b8" />
                    <Text className="text-slate-500 text-xs ml-1 flex-1" numberOfLines={1}>
                        {item.address}
                    </Text>
                </View>
            </View>

            {canAssign && (
                <View className="ml-11 mt-2 flex-row items-center gap-1.5">
                    <UserPlus size={12} color="#0EA5E9" />
                    <Text className="text-xs text-blue-500">Long press to assign driver</Text>
                </View>
            )}
        </TouchableOpacity>
    );
};

// ============================================================================
// Main Screen
// ============================================================================

export default function ShipmentListScreen() {
    const navigation = useNavigation<NativeStackNavigationProp<ManagerStackParamList>>();
    const { companyId } = useCompany();
    const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'assigned'>('all');
    const [searchQuery, setSearchQuery] = useState('');

    // Modal state
    const [assignmentModalVisible, setAssignmentModalVisible] = useState(false);
    const [selectedShipment, setSelectedShipment] = useState<ModalShipment | null>(null);

    // Convex mutation for assigning driver
    const assignDriver = useMutation(api.shipments.mutations.assignDriver);

    const filteredShipments = MOCK_SHIPMENTS.filter(s => {
        const matchesTab = activeTab === 'all' || s.status === activeTab || (activeTab === 'assigned' && s.status === 'in_transit');
        const matchesSearch = s.trackingNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.customerName.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesTab && matchesSearch;
    });

    /**
     * Opens driver assignment modal for a shipment
     */
    const handleOpenAssignmentModal = (shipment: Shipment) => {
        if (shipment.status !== 'pending') {
            Alert.alert('Cannot Assign', 'Only pending shipments can be assigned to a driver.');
            return;
        }

        setSelectedShipment({
            id: shipment.id,
            trackingNumber: shipment.trackingNumber,
            customerName: shipment.customerName,
            address: shipment.address,
        });
        setAssignmentModalVisible(true);
    };

    /**
     * Handles shipment assignment to driver
     */
    const handleAssignDriver = async (driverId: Id<'drivers'>, driverName: string) => {
        if (!selectedShipment || !companyId) return;

        try {
            // Find the actual Convex shipment ID
            const shipment = MOCK_SHIPMENTS.find(s => s.id === selectedShipment.id);
            if (!shipment) {
                throw new Error('Shipment not found');
            }

            await assignDriver({
                shipmentId: shipment._id,
                driverId: driverId,
                assignmentReason: `Manual assignment via Shipment List by ${driverName}`,
            });

            Alert.alert(
                'Driver Assigned',
                `${selectedShipment.trackingNumber} has been assigned to ${driverName}.`,
                [{ text: 'OK', onPress: () => setAssignmentModalVisible(false) }]
            );
        } catch (error) {
            console.error('[ShipmentListScreen] Assignment error:', error);
            Alert.alert(
                'Assignment Failed',
                error instanceof Error ? error.message : 'Failed to assign driver. Please try again.'
            );
        }
    };

    return (
        <SafeAreaView className="flex-1 bg-slate-50" edges={['top']} testID="shipment-list-screen">
            {/* Header */}
            <View className="px-5 pt-2 pb-4 bg-white border-b border-slate-200">
                <View className="flex-row justify-between items-center mb-4">
                    <Text className="text-2xl font-bold text-slate-900">Shipments</Text>
                    <TouchableOpacity
                        className="bg-slate-100 p-2 rounded-full"
                        testID="+"
                        onPress={() => {
                            console.log('Add Shipment');
                            navigation.navigate('ShipmentNew');
                        }}
                        accessibilityLabel="Create new shipment"
                        accessibilityRole="button"
                    >
                        <Plus size={24} color="#0f172a" />
                    </TouchableOpacity>
                </View>

                {/* Search Bar */}
                <View className="flex-row items-center bg-slate-100 rounded-xl px-3 py-2.5">
                    <Search size={18} color="#64748b" />
                    <TextInput
                        className="flex-1 ml-2 text-slate-900 font-medium"
                        placeholder="Search tracking # or customer..."
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        placeholderTextColor="#94a3b8"
                    />
                    <TouchableOpacity>
                        <Filter size={18} color="#64748b" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Tabs */}
            <View className="flex-row px-5 py-4 space-x-2">
                {(['all', 'pending', 'assigned'] as const).map((tab) => (
                    <TouchableOpacity
                        key={tab}
                        testID={`shipments-tab-${tab}`}
                        onPress={() => setActiveTab(tab)}
                        className={`px-4 py-2 rounded-full border ${activeTab === tab
                                ? 'bg-slate-900 border-slate-900'
                                : 'bg-white border-slate-200'
                            }`}
                    >
                        <Text
                            className={`font-semibold capitalize ${activeTab === tab ? 'text-white' : 'text-slate-600'
                                }`}
                        >
                            {tab}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* List */}
            <FlatList
                data={filteredShipments}
                keyExtractor={item => item.id}
                renderItem={({ item }) => (
                    <ShipmentCard
                        item={item}
                        onLongPress={() => handleOpenAssignmentModal(item)}
                    />
                )}
                contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View className="items-center justify-center py-10">
                        <Package size={48} color="#cbd5e1" />
                        <Text className="text-slate-400 mt-4 font-medium">No shipments found</Text>
                    </View>
                }
            />

            {/* Driver Assignment Modal */}
            <DriverAssignmentModal
                visible={assignmentModalVisible}
                onClose={() => setAssignmentModalVisible(false)}
                shipment={selectedShipment}
                companyId={companyId}
                onAssign={handleAssignDriver}
            />
        </SafeAreaView>
    );
}
