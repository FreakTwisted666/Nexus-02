/**
 * NEXUS Manager App - Shipment List Screen
 *
 * Purpose:
 * View and manage shipments with manual dispatch capabilities.
 * Allows managers to filter by status and assign drivers.
 */

import React, { useState } from 'react';
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import {
    Package,
    Search,
    Filter,
    MoreVertical,
    Truck,
    MapPin,
    Clock,
    ArrowRight,
    Plus,
} from 'lucide-react-native';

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

// ============================================================================
// Mock Data & Types
// ============================================================================

type ShipmentStatus = 'pending' | 'assigned' | 'in_transit' | 'delivered' | 'failed';

interface Shipment {
    id: string;
    trackingNumber: string;
    customerName: string;
    address: string;
    status: ShipmentStatus;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    timestamp: string;
}

const MOCK_SHIPMENTS: Shipment[] = [
    {
        id: '1',
        trackingNumber: 'NXS-8821',
        customerName: 'Acme Corp Logistics',
        address: '123 Enterprise Blvd, BGC, Taguig',
        status: 'pending',
        priority: 'urgent',
        timestamp: '10:30 AM',
    },
    {
        id: '2',
        trackingNumber: 'NXS-9932',
        customerName: 'Juan Dela Cruz',
        address: '45 Mahogany St, Forbes Park, Makati',
        status: 'pending',
        priority: 'high',
        timestamp: '11:15 AM',
    },
    {
        id: '3',
        trackingNumber: 'NXS-7743',
        customerName: 'Maria Santos',
        address: 'Unit 402, Vertis North, Quezon City',
        status: 'assigned',
        priority: 'medium',
        timestamp: '09:45 AM',
    },
    {
        id: '4',
        trackingNumber: 'NXS-5564',
        customerName: 'Lazada Hub',
        address: 'Warehouse A, Pasig City',
        status: 'in_transit',
        priority: 'low',
        timestamp: '08:00 AM',
    },
];

// ============================================================================
// Components
// ============================================================================

const ShipmentCard = ({ item }: { item: Shipment }) => {
    const getStatusColor = (status: ShipmentStatus) => {
        switch (status) {
            case 'pending': return 'bg-yellow-100 text-yellow-800';
            case 'assigned': return 'bg-blue-100 text-blue-800';
            case 'in_transit': return 'bg-purple-100 text-purple-800';
            case 'delivered': return 'bg-green-100 text-green-800';
            case 'failed': return 'bg-red-100 text-red-800';
            default: return 'bg-slate-100 text-slate-800';
        }
    };

    const getPriorityBadge = (priority: string) => {
        if (priority === 'urgent') return <View className="bg-red-500 w-2 h-2 rounded-full absolute top-3 right-3" />;
        return null;
    };

    return (
        <TouchableOpacity className="bg-white p-4 rounded-xl border border-slate-100 mb-3 active:bg-slate-50">
            {getPriorityBadge(item.priority)}

            <View className="flex-row justify-between items-start mb-2">
                <View className="flex-row items-center">
                    <View className="bg-slate-100 p-2 rounded-lg mr-3">
                        <Package size={20} color="#475569" />
                    </View>
                    <View>
                        <Text className="text-slate-900 font-bold text-base">{item.trackingNumber}</Text>
                        <Text className="text-slate-500 text-xs">{item.timestamp}</Text>
                    </View>
                </View>
                <View className={`px-2 py-1 rounded-md ${getStatusColor(item.status).split(' ')[0]}`}>
                    <Text className={`text-xs font-semibold capitalize ${getStatusColor(item.status).split(' ')[1]}`}>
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
        </TouchableOpacity>
    );
};

// ============================================================================
// Main Screen
// ============================================================================

export default function ShipmentListScreen() {
    const navigation = useNavigation<NativeStackNavigationProp<ManagerStackParamList>>();
    const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'assigned'>('all');
    const [searchQuery, setSearchQuery] = useState('');

    const filteredShipments = MOCK_SHIPMENTS.filter(s => {
        const matchesTab = activeTab === 'all' || s.status === activeTab || (activeTab === 'assigned' && s.status === 'in_transit');
        const matchesSearch = s.trackingNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.customerName.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesTab && matchesSearch;
    });

    return (
        <SafeAreaView className="flex-1 bg-slate-50" edges={['top']}>
            {/* Header */}
            <View className="px-5 pt-2 pb-4 bg-white border-b border-slate-200">
                <View className="flex-row justify-between items-center mb-4">
                    <Text className="text-2xl font-bold text-slate-900">Shipments</Text>
                    <TouchableOpacity
                        className="bg-slate-100 p-2 rounded-full"
                        onPress={() => navigation.navigate('ShipmentNew')}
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
                renderItem={({ item }) => <ShipmentCard item={item} />}
                contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View className="items-center justify-center py-10">
                        <Package size={48} color="#cbd5e1" />
                        <Text className="text-slate-400 mt-4 font-medium">No shipments found</Text>
                    </View>
                }
            />
        </SafeAreaView>
    );
}
