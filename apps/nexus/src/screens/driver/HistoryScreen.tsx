/**
 * NEXUS Driver App - History Screen
 *
 * Purpose:
 * View completed delivery history and performance metrics.
 * Allows drivers to review past jobs and track their efficiency.
 */

import React, { useState } from 'react';
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
    Calendar,
    CheckCircle,
    XCircle,
    Clock,
    MapPin,
    ChevronRight,
    TrendingUp,
    Award
} from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';

// ============================================================================
// Mock Data & Types
// ============================================================================

interface DeliveryRecord {
    id: string;
    trackingNumber: string;
    customerName: string;
    address: string;
    status: 'completed' | 'failed';
    date: string;
    time: string;
    earnings?: string;
}

type DriverStackParamList = {
    Route: undefined;
    PODCapture: { shipmentId: string };
    Checklist: undefined;
    History: undefined;
};

const MOCK_HISTORY: DeliveryRecord[] = [
    {
        id: '1',
        trackingNumber: 'NXS-8821',
        customerName: 'Acme Corp',
        address: 'BGC, Taguig',
        status: 'completed',
        date: 'Today',
        time: '14:30',
    },
    {
        id: '2',
        trackingNumber: 'NXS-9932',
        customerName: 'J. Dela Cruz',
        address: 'Makati City',
        status: 'completed',
        date: 'Today',
        time: '11:15',
    },
    {
        id: '3',
        trackingNumber: 'NXS-5564',
        customerName: 'Lazada Hub',
        address: 'Pasig City',
        status: 'failed',
        date: 'Yesterday',
        time: '16:00',
    },
    {
        id: '4',
        trackingNumber: 'NXS-2221',
        customerName: 'P. Reyes',
        address: 'Quezon City',
        status: 'completed',
        date: 'Yesterday',
        time: '13:45',
    },
    {
        id: '5',
        trackingNumber: 'NXS-1111',
        customerName: 'M. Santos',
        address: 'Manila',
        status: 'completed',
        date: 'Jan 15',
        time: '09:30',
    },
];

// ============================================================================
// Components
// ============================================================================

const StatCard = ({ icon: Icon, value, label, color }: any) => (
    <View className="bg-white flex-1 p-4 rounded-2xl border border-slate-100 items-start mx-1 shadow-sm">
        <View className={`p-2 rounded-full mb-2 ${color.bg}`}>
            <Icon size={18} color={color.icon} />
        </View>
        <Text className="text-slate-900 text-2xl font-bold">{value}</Text>
        <Text className="text-slate-500 text-xs font-medium uppercase tracking-wide">{label}</Text>
    </View>
);

const HistoryItem = ({ item }: { item: DeliveryRecord }) => (
    <TouchableOpacity className="bg-white p-4 rounded-xl border border-slate-100 mb-3 flex-row items-center active:bg-slate-50">
        <View className={`w-10 h-10 rounded-full items-center justify-center mr-4 ${item.status === 'completed' ? 'bg-green-100' : 'bg-red-100'
            }`}>
            {item.status === 'completed' ? (
                <CheckCircle size={20} color="#15803d" />
            ) : (
                <XCircle size={20} color="#b91c1c" />
            )}
        </View>

        <View className="flex-1">
            <View className="flex-row justify-between mb-1">
                <Text className="text-slate-900 font-bold text-base">{item.customerName}</Text>
                <Text className="text-slate-400 text-xs">{item.time}</Text>
            </View>
            <View className="flex-row items-center mb-1">
                <MapPin size={12} color="#94a3b8" />
                <Text className="text-slate-500 text-xs ml-1">{item.address}</Text>
            </View>
            <Text className="text-slate-400 text-[10px] tracking-wider uppercase font-medium">
                {item.trackingNumber} • {item.date}
            </Text>
        </View>

        <ChevronRight size={18} color="#cbd5e1" />
    </TouchableOpacity>
);

// ============================================================================
// Main Screen
// ============================================================================

export default function HistoryScreen() {
    const navigation = useNavigation<NativeStackNavigationProp<DriverStackParamList>>();

    return (
        <SafeAreaView className="flex-1 bg-slate-50" edges={['top']} testID="history-screen">
            {/* Header */}
            <View className="px-5 pt-2 pb-6 flex-row items-center justify-between bg-white border-b border-slate-200" testID="history-header">
                <View>
                    <Text className="text-2xl font-bold text-slate-900">History</Text>
                    <Text className="text-slate-500 text-sm">Review your past deliveries</Text>
                </View>
                <View className="bg-slate-100 p-2 rounded-full border border-slate-200">
                    <Calendar size={24} color="#0f172a" />
                </View>
            </View>

            <View className="flex-1">
                {/* Stats Row */}
                <View className="flex-row px-4 py-6" testID="history-stats-row">
                    <StatCard
                        icon={CheckCircle}
                        value="142"
                        label="Completed"
                        color={{ bg: "bg-green-100", icon: "#15803d" }}
                    />
                    <StatCard
                        icon={TrendingUp}
                        value="94%"
                        label="On-Time Rate"
                        color={{ bg: "bg-blue-100", icon: "#1d4ed8" }}
                    />
                    <StatCard
                        icon={Award}
                        value="4.9"
                        label="Rating"
                        color={{ bg: "bg-amber-100", icon: "#b45309" }}
                    />
                </View>

                <View className="px-5 mb-3 flex-row items-center justify-between">
                    <Text className="text-slate-900 font-bold text-lg">Recent Deliveries</Text>
                    <TouchableOpacity testID="view-report-button">
                        <Text className="text-primary font-semibold text-sm">View Report</Text>
                    </TouchableOpacity>
                </View>

                {/* History List */}
                <FlatList
                    data={MOCK_HISTORY}
                    keyExtractor={item => item.id}
                    renderItem={({ item }) => <HistoryItem item={item} />}
                    contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                        <View className="items-center justify-center py-10">
                            <Clock size={48} color="#cbd5e1" />
                            <Text className="text-slate-400 mt-4 font-medium">No history yet</Text>
                        </View>
                    }
                />
            </View>
        </SafeAreaView>
    );
}
