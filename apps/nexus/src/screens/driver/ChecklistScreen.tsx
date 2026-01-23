/**
 * NEXUS Driver App - Checklist Screen
 *
 * Purpose:
 * Pre-trip vehicle inspection checklist to ensure safety and compliance.
 * Drivers must mark items as Pass/Fail before starting their route.
 *
 * Integration:
 * - Creates maintenance reminder records in Convex on successful inspection
 * - Uses vehicles:createMaintenanceReminder mutation
 */

import React, { useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Switch,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@clerk/clerk-expo';
import { useConvex, useMutation } from 'convex/react';
import {
    CheckSquare,
    Camera,
    AlertCircle,
    Truck,
    ArrowRight,
    Info
} from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import type { Id } from '../../../../convex/_generated/dataModel';
import { api } from '../../../../convex/_generated/api';

// ============================================================================
// Types
// ============================================================================

interface ChecklistItem {
    id: string;
    label: string;
    category: 'Exterior' | 'Interior' | 'Engine';
    passed: boolean;
    required: boolean;
}

type DriverStackParamList = {
    Route: undefined;
    PODCapture: { shipmentId: string };
    Checklist: undefined;
    History: undefined;
};

/**
 * Props for ChecklistScreen component
 */
interface ChecklistScreenProps {
    /** Convex client for backend mutations (optional, for when backend is connected) */
    convexClient?: {
        mutation: (name: string, args: Record<string, unknown>) => Promise<unknown>;
    };
    /** Vehicle ID for maintenance reminder (defaults to mock value) */
    vehicleId?: string;
    /** Company ID for maintenance reminder (defaults to mock value) */
    companyId?: string;
}

// Default checklist items for pre-trip inspection
const INITIAL_CHECKLIST: ChecklistItem[] = [
    { id: '1', label: 'Tires (Pressure & Tread)', category: 'Exterior', passed: false, required: true },
    { id: '2', label: 'Headlights & Signals', category: 'Exterior', passed: false, required: true },
    { id: '3', label: 'Mirrors & Windows', category: 'Exterior', passed: false, required: true },
    { id: '4', label: 'Seatbelts', category: 'Interior', passed: false, required: true },
    { id: '5', label: 'Dashboard Warning Lights', category: 'Interior', passed: false, required: true },
    { id: '6', label: 'Fuel Level (> 50%)', category: 'Interior', passed: false, required: true },
    { id: '7', label: 'Engine Oil Level', category: 'Engine', passed: false, required: true },
    { id: '8', label: 'Brake Fluid', category: 'Engine', passed: false, required: true },
];

// Constants
const MOCK_VEHICLE_ID = 'vehicle_123';
const MOCK_COMPANY_ID = 'comp_demo123';
const NEXT_SERVICE_DAYS = 30;

// ============================================================================
// Main Screen
// ============================================================================

interface ChecklistScreenNavigationProps {
    route?: {
        params?: {
            vehicleId?: string;
            companyId?: string;
        };
    };
}

/**
 * ChecklistScreen Component
 *
 * Handles pre-trip vehicle inspection and creates maintenance reminders
 * via Convex mutation on successful completion.
 *
 * @param props - Component props including Convex client
 * @returns JSX component
 */
export default function ChecklistScreen(props: ChecklistScreenProps = {}) {
    const { convexClient, vehicleId: propVehicleId, companyId: propCompanyId } = props;
    const navigation = useNavigation<NativeStackNavigationProp<DriverStackParamList>>();
    const convex = useConvex();
    const { userId } = useAuth();
    const createMaintenanceReminder = useMutation(api.vehicles.createMaintenanceReminder);

    // State management
    const [checklist, setChecklist] = useState<ChecklistItem[]>(INITIAL_CHECKLIST);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Get vehicle/company IDs from props or use mock values
    const vehicleId = propVehicleId || MOCK_VEHICLE_ID;
    const companyId = propCompanyId || MOCK_COMPANY_ID;

    /**
     * Toggles the pass/fail state of a checklist item
     */
    const toggleItem = (id: string, value: boolean) => {
        setChecklist(prev =>
            prev.map(item => item.id === id ? { ...item, passed: value } : item)
        );
    };

    /**
     * Calculates inspection completion percentage
     */
    const getProgress = (): number => {
        const passed = checklist.filter(i => i.passed).length;
        const total = checklist.length;
        return Math.round((passed / total) * 100);
    };

    /**
     * Submits the inspection checklist and creates maintenance reminder
     *
     * Validates all items are passed, then calls Convex mutation to record
     * the inspection completion and schedule next service reminder.
     */
    const submitInspection = async () => {
        const failedItems = checklist.filter(i => !i.passed);

        if (failedItems.length > 0) {
            Alert.alert(
                "Inspection Incomplete",
                "Please ensure all safety checks are passed before proceeding.",
                [{ text: "OK" }]
            );
            return;
        }

        setIsSubmitting(true);

        try {
            let resolvedVehicleId = vehicleId;
            let resolvedCompanyId = companyId;

            if ((!propVehicleId || !propCompanyId) && userId) {
                const driver = await convex.query(api.drivers.getByUserId, { userId });
                const driverProfile = driver as unknown as {
                    companyId: string;
                    assignedVehicleId?: string;
                } | null;

                if (driverProfile?.assignedVehicleId) {
                    resolvedVehicleId = driverProfile.assignedVehicleId;
                    resolvedCompanyId = String(driverProfile.companyId);
                }
            }

            // Create maintenance reminder via Convex mutation
            const args = {
                    vehicleId: resolvedVehicleId as unknown as Id<'vehicles'>,
                    companyId: resolvedCompanyId,
                    urgency: 'month',
                    predictedIssues: [], // No issues detected during routine inspection
                    recommendations: [
                        'Routine pre-trip inspection completed successfully',
                        'Next service due in 30 days'
                    ],
                    nextServiceDate: Date.now() + NEXT_SERVICE_DAYS * 24 * 60 * 60 * 1000,
                    createdAt: Date.now(),
                };

            if (convexClient) {
                await convexClient.mutation('vehicles:createMaintenanceReminder', args);
            } else {
                await createMaintenanceReminder(args);
            }

            Alert.alert(
                "Inspection Passed",
                "Vehicle is ready for the route.",
                [{ text: "Start Route", onPress: () => navigation.replace('Route') }]
            );
        } catch (error) {
            console.error('[ChecklistScreen] Failed to submit inspection:', error);
            Alert.alert(
                "Submission Failed",
                "Failed to submit inspection. Please try again.",
                [{ text: "OK" }]
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    /**
     * Renders a checklist section with all items for a given category
     */
    const renderSection = (category: string) => {
        const items = checklist.filter(i => i.category === category);
        return (
            <View className="mb-6" key={category}>
                <Text className="text-slate-500 font-bold uppercase text-xs mb-3 tracking-wider px-1">{category}</Text>
                <View className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
                    {items.map((item, index) => (
                        <View
                            key={item.id}
                            className={`flex-row items-center justify-between p-4 ${index !== items.length - 1 ? 'border-b border-slate-50' : ''
                                }`}
                        >
                            <View className="flex-1 mr-4">
                                <Text className="text-slate-900 font-medium text-base">{item.label}</Text>
                                {item.required && (
                                    <Text className="text-red-500 text-[10px] font-bold mt-0.5">REQ</Text>
                                )}
                            </View>
                            <Switch
                                trackColor={{ false: "#e2e8f0", true: "#0ea5e9" }}
                                thumbColor={"#fff"}
                                ios_backgroundColor="#e2e8f0"
                                onValueChange={(val) => toggleItem(item.id, val)}
                                value={item.passed}
                            />
                        </View>
                    ))}
                </View>
            </View>
        );
    };

    const allPassed = checklist.every(i => i.passed);

    return (
        <SafeAreaView className="flex-1 bg-slate-50" edges={['top']} testID="checklist-screen">
            {/* Header */}
            <View className="px-5 pt-2 pb-6 flex-row items-center justify-between bg-white border-b border-slate-200" testID="checklist-header">
                <View>
                    <Text className="text-2xl font-bold text-slate-900">Pre-Trip Check</Text>
                    <Text className="text-slate-500 text-sm">Vehicle ID: V-9932 (L300 Van)</Text>
                </View>
                <View className="bg-primary/10 p-3 rounded-full">
                    <Truck size={24} color="#0ea5e9" />
                </View>
            </View>

            <ScrollView className="flex-1 px-5 pt-6" showsVerticalScrollIndicator={false} testID="checklist-scroll">
                {/* Progress Card */}
                <View className="bg-slate-900 p-5 rounded-2xl mb-8 flex-row items-center shadow-lg" testID="checklist-progress-card">
                    <View className="flex-1">
                        <Text className="text-white font-bold text-lg mb-1">Safety First</Text>
                        <Text className="text-slate-400 text-sm leading-5">
                            Complete all checks to unlock your route.
                        </Text>
                    </View>
                    <View className="bg-white/10 w-16 h-16 rounded-full items-center justify-center border-2 border-primary">
                        <Text className="text-white font-bold text-lg" testID="checklist-progress-percent">{getProgress()}%</Text>
                    </View>
                </View>

                {/* Categories */}
                {renderSection('Exterior')}
                {renderSection('Interior')}
                {renderSection('Engine')}

                {/* Footer Padding */}
                <View className="h-24" />
            </ScrollView>

            {/* Sticky Bottom Action */}
            <View className="absolute bottom-0 left-0 right-0 p-5 bg-white border-t border-slate-200 shadow-md" testID="checklist-footer">
                <TouchableOpacity
                    className={`py-4 rounded-xl flex-row items-center justify-center ${allPassed && !isSubmitting
                            ? 'bg-primary shadow-primary/30'
                            : 'bg-slate-200'
                        }`}
                    onPress={submitInspection}
                    disabled={!allPassed || isSubmitting}
                    testID="submit-checklist-button"
                >
                    {isSubmitting ? (
                        <>
                            <ActivityIndicator size="small" color={allPassed ? "#ffffff" : "#64748b"} />
                            <Text className="font-bold text-lg ml-2 text-slate-500">Verifying...</Text>
                        </>
                    ) : (
                        <>
                            <Text className={`font-bold text-lg mr-2 ${allPassed ? 'text-white' : 'text-slate-400'
                                }`}>
                                Submit Inspection
                            </Text>
                            <ArrowRight size={20} color={allPassed ? "white" : "#94a3b8"} />
                        </>
                    )}
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}
