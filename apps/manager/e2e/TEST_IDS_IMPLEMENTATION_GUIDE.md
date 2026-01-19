# Test IDs Implementation Guide

This document lists all the `testID` props that need to be added to the Manager App components for E2E testing to work properly.

## Overview

Before the E2E tests can run successfully, all test IDs must be added to the corresponding React components. This guide maps test IDs to components.

## Dashboard Screen (`DashboardScreen.tsx`)

```tsx
export default function DashboardScreen() {
  return (
    <SafeAreaView testID={ManagerTestIds.DASHBOARD_SCREEN} className="flex-1 bg-slate-50">
      {/* Header */}
      <TouchableOpacity
        testID={ManagerTestIds.SETTINGS_BUTTON}
        onPress={() => console.log('[Dashboard] Settings pressed')}
      >
        <Activity size={24} color="#0EA5E9" strokeWidth={2.5} />
      </TouchableOpacity>

      {/* Fraud Alerts Preview */}
      {kpiData.fraudAlerts.count > 0 && (
        <View testID={ManagerTestIds.FRAUD_ALERT_CARD}>
          {/* Alert content */}
        </View>
      )}

      {/* KPI Cards */}
      <KPICard testID={ManagerTestIds.KPI_CARD} />

      {/* Active Routes */}
      <RouteCard testID={ManagerTestIds.ACTIVE_ROUTE_CARD} />

      {/* AI Command Button */}
      <TouchableOpacity
        testID={ManagerTestIds.AI_COMMAND_BUTTON}
        onPress={handleAutoAssign}
      >
        <Zap size={18} color="white" />
      </TouchableOpacity>

      {/* Auto-Assign Button */}
      <TouchableOpacity
        testID={ManagerTestIds.AUTO_ASSIGN_BUTTON}
        onPress={handleAutoAssign}
      >
        <Text>Auto-Assign</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
```

## Shipment List Screen (`ShipmentListScreen.tsx`)

```tsx
export default function ShipmentListScreen() {
  return (
    <SafeAreaView testID={ManagerTestIds.SHIPMENT_LIST_SCREEN} className="flex-1 bg-slate-50">
      {/* Header */}
      <TouchableOpacity
        testID={ManagerTestIds.NEW_SHIPMENT_BUTTON}
        onPress={() => navigation.navigate('ShipmentNew')}
      >
        <Plus size={24} color="#0f172a" />
      </TouchableOpacity>

      {/* Search Bar */}
      <TextInput
        testID={ManagerTestIds.SHIPMENT_SEARCH_INPUT}
        placeholder="Search tracking # or customer..."
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      {/* Filter Button */}
      <TouchableOpacity testID={ManagerTestIds.SHIPMENT_FILTER_BUTTON}>
        <Filter size={18} color="#64748b" />
      </TouchableOpacity>

      {/* Shipment Cards */}
      <TouchableOpacity testID={ManagerTestIds.SHIPMENT_CARD}>
        {/* Card content */}
      </TouchableOpacity>
    </SafeAreaView>
  );
}
```

## Shipment New Screen (`ShipmentNewScreen.tsx`)

```tsx
export default function ShipmentNewScreen() {
  return (
    <SafeAreaView testID={ManagerTestIds.SHIPMENT_NEW_SCREEN} className="flex-1 bg-slate-50">
      {/* Header */}
      <TouchableOpacity testID={ManagerTestIds.BACK_BUTTON} onPress={() => navigation.goBack()}>
        <ArrowLeft size={24} color="#0EA5E9" />
      </TouchableOpacity>

      {/* Customer Information */}
      <TextInput
        testID={ManagerTestIds.CUSTOMER_NAME_INPUT}
        value={customerName}
        onChangeText={setCustomerName}
        placeholder="Enter customer name"
      />

      <TextInput
        testID={ManagerTestIds.CUSTOMER_PHONE_INPUT}
        value={customerPhone}
        onChangeText={setCustomerPhone}
        placeholder="+639123456789"
        keyboardType="phone-pad"
      />

      {/* Pickup Information */}
      <TextInput
        testID={ManagerTestIds.PICKUP_ADDRESS_INPUT}
        value={pickupAddress}
        onChangeText={setPickupAddress}
        placeholder="Enter pickup address"
        multiline
      />

      <TextInput
        testID={ManagerTestIds.PICKUP_COORDINATES_INPUT}
        value={pickupCoordinates}
        onChangeText={setPickupCoordinates}
        placeholder="e.g., 14.5995, 120.9842"
      />

      <TouchableOpacity testID={ManagerTestIds.PICKUP_TIME_START} onPress={() => openDateTimePicker('pickupStart')}>
        <Clock size={18} />
        <Text>Pickup Start</Text>
      </TouchableOpacity>

      <TouchableOpacity testID={ManagerTestIds.PICKUP_TIME_END} onPress={() => openDateTimePicker('pickupEnd')}>
        <Clock size={18} />
        <Text>Pickup End</Text>
      </TouchableOpacity>

      {/* Delivery Information */}
      <TextInput
        testID={ManagerTestIds.DELIVERY_ADDRESS_INPUT}
        value={deliveryAddress}
        onChangeText={setDeliveryAddress}
        placeholder="Enter delivery address"
        multiline
      />

      <TextInput
        testID={ManagerTestIds.DELIVERY_COORDINATES_INPUT}
        value={deliveryCoordinates}
        onChangeText={setDeliveryCoordinates}
        placeholder="e.g., 14.6760, 121.0437"
      />

      <TouchableOpacity testID={ManagerTestIds.DELIVERY_TIME_START} onPress={() => openDateTimePicker('deliveryStart')}>
        <Clock size={18} />
        <Text>Delivery Start</Text>
      </TouchableOpacity>

      <TouchableOpacity testID={ManagerTestIds.DELIVERY_TIME_END} onPress={() => openDateTimePicker('deliveryEnd')}>
        <Clock size={18} />
        <Text>Delivery End</Text>
      </TouchableOpacity>

      {/* Package Information */}
      <TextInput
        testID={ManagerTestIds.PACKAGE_WEIGHT_INPUT}
        value={packageWeight}
        onChangeText={setPackageWeight}
        placeholder="0.0"
        keyboardType="decimal-pad"
      />

      <TextInput
        testID={ManagerTestIds.PACKAGE_LENGTH_INPUT}
        value={packageDimensions.length}
        onChangeText={(text) => setPackageDimensions(prev => ({ ...prev, length: text }))}
        placeholder="0"
        keyboardType="decimal-pad"
      />

      <TextInput
        testID={ManagerTestIds.PACKAGE_WIDTH_INPUT}
        value={packageDimensions.width}
        onChangeText={(text) => setPackageDimensions(prev => ({ ...prev, width: text }))}
        placeholder="0"
        keyboardType="decimal-pad"
      />

      <TextInput
        testID={ManagerTestIds.PACKAGE_HEIGHT_INPUT}
        value={packageDimensions.height}
        onChangeText={(text) => setPackageDimensions(prev => ({ ...prev, height: text }))}
        placeholder="0"
        keyboardType="decimal-pad"
      />

      <TextInput
        testID={ManagerTestIds.PACKAGE_DESCRIPTION_INPUT}
        value={packageDescription}
        onChangeText={setPackageDescription}
        placeholder="Brief package description"
      />

      <TextInput
        testID={ManagerTestIds.PACKAGE_CATEGORY_INPUT}
        value={packageCategory}
        onChangeText={setPackageCategory}
        placeholder="e.g., Electronics, Documents"
      />

      <TextInput
        testID={ManagerTestIds.PACKAGE_VALUE_INPUT}
        value={packageValue}
        onChangeText={setPackageValue}
        placeholder="0.00"
        keyboardType="decimal-pad"
      />

      {/* Priority Selection */}
      <TouchableOpacity testID={ManagerTestIds.PRIORITY_NORMAL} onPress={() => setSelectedPriority('normal')}>
        <Text>Normal</Text>
      </TouchableOpacity>

      <TouchableOpacity testID={ManagerTestIds.PRIORITY_HIGH} onPress={() => setSelectedPriority('high')}>
        <Text>High</Text>
      </TouchableOpacity>

      <TouchableOpacity testID={ManagerTestIds.PRIORITY_URGENT} onPress={() => setSelectedPriority('urgent')}>
        <Text>Urgent</Text>
      </TouchableOpacity>

      {/* Toggle Options */}
      <TouchableOpacity
        testID={ManagerTestIds.SIGNATURE_REQUIRED_TOGGLE}
        onPress={() => setRequiresSignature(!requiresSignature)}
      >
        <CheckCircle size={18} />
        <Text>Signature Required</Text>
      </TouchableOpacity>

      <TouchableOpacity
        testID={ManagerTestIds.FRAGILE_TOGGLE}
        onPress={() => setIsFragile(!isFragile)}
      >
        <AlertCircle size={18} />
        <Text>Fragile</Text>
      </TouchableOpacity>

      {/* Additional Information */}
      <TextInput
        testID={ManagerTestIds.SPECIAL_INSTRUCTIONS_INPUT}
        value={specialInstructions}
        onChangeText={setSpecialInstructions}
        placeholder="e.g., Call 30 minutes before delivery"
        multiline
      />

      <TextInput
        testID={ManagerTestIds.NOTES_INPUT}
        value={notes}
        onChangeText={setNotes}
        placeholder="Add internal notes for this shipment"
        multiline
      />

      {/* Submit Button */}
      <TouchableOpacity
        testID={ManagerTestIds.CREATE_SHIPMENT_BUTTON}
        onPress={handleSubmit}
        disabled={isSubmitting}
      >
        <Save size={20} />
        <Text>Create Shipment</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
```

## Exception Center Screen (`ExceptionCenterScreen.tsx`)

```tsx
export default function ExceptionCenterScreen() {
  return (
    <SafeAreaView testID={ManagerTestIds.EXCEPTION_CENTER_SCREEN} className="flex-1 bg-slate-50">
      {/* Search Bar */}
      <TextInput
        testID={ManagerTestIds.EXCEPTION_SEARCH_INPUT}
        placeholder="Search by driver name..."
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      {/* Filter Button */}
      <TouchableOpacity
        testID={ManagerTestIds.EXCEPTION_FILTER_BUTTON}
        onPress={() => setFilterModalVisible(true)}
      >
        <Filter size={18} />
        <Text>Filters</Text>
      </TouchableOpacity>

      {/* Exception Cards */}
      <TouchableOpacity
        testID={ManagerTestIds.EXCEPTION_CARD}
        onPress={() => handleExceptionPress(exception)}
      >
        {/* Card content */}
      </TouchableOpacity>

      {/* Exception Detail Modal */}
      <Modal visible={detailModalVisible}>
        <View testID={ManagerTestIds.EXCEPTION_DETAIL_CARD}>
          {/* Exception details */}

          {/* Action Buttons */}
          <TouchableOpacity
            testID={ManagerTestIds.INVESTIGATING_BUTTON}
            onPress={() => handleStatusUpdate('investigating')}
          >
            <Text>Investigating</Text>
          </TouchableOpacity>

          <TouchableOpacity
            testID={ManagerTestIds.RESOLVE_EXCEPTION_BUTTON}
            onPress={() => handleStatusUpdate('resolved')}
          >
            <Text>Resolved</Text>
          </TouchableOpacity>

          <TouchableOpacity
            testID={ManagerTestIds.CONTACT_DRIVER_BUTTON}
            onPress={() => onContactDriver(exception.driver.phone)}
          >
            <Phone size={18} />
            <Text>Contact Driver</Text>
          </TouchableOpacity>

          <TouchableOpacity
            testID={ManagerTestIds.VIEW_ON_MAP_BUTTON}
            onPress={onViewMap}
          >
            <MapPin size={18} />
            <Text>View on Map</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
```

## Settings Screen (`SettingsScreen.tsx`)

```tsx
export default function SettingsScreen() {
  return (
    <SafeAreaView testID={ManagerTestIds.SETTINGS_SCREEN} className="flex-1 bg-slate-50">
      {/* AI Configuration */}
      <TouchableOpacity
        testID={ManagerTestIds.AI_MODEL_SELECT}
        onPress={() => setSelectedModel('gemini-2.0-flash')}
      >
        <Text>Gemini 2.0 Flash</Text>
      </TouchableOpacity>

      <View testID={ManagerTestIds.TEMPERATURE_SLIDER}>
        <Slider
          value={temperature}
          onValueChange={setTemperature}
        />
      </View>

      <TextInput
        testID={ManagerTestIds.MAX_TOKENS_INPUT}
        value={maxTokens}
        onChangeText={setMaxTokens}
        keyboardType="number-pad"
      />

      <TouchableOpacity
        testID={ManagerTestIds.SAVE_AI_CONFIG_BUTTON}
        onPress={handleSaveAIConfig}
      >
        <Save size={18} />
        <Text>Save AI Configuration</Text>
      </TouchableOpacity>

      {/* Budget Management */}
      <TouchableOpacity
        testID={ManagerTestIds.EDIT_BUDGET_BUTTON}
        onPress={() => setEditBudget(true)}
      >
        <Text>Edit Monthly Budget</Text>
      </TouchableOpacity>

      {editBudget && (
        <>
          <TextInput
            testID={ManagerTestIds.BUDGET_INPUT}
            value={newBudget}
            onChangeText={setNewBudget}
            keyboardType="decimal-pad"
          />
          <TouchableOpacity
            testID={ManagerTestIds.SAVE_BUDGET_BUTTON}
            onPress={handleSaveBudget}
          >
            <Text>Save Budget</Text>
          </TouchableOpacity>
        </>
      )}

      {/* API Key Management */}
      <TouchableOpacity
        testID={ManagerTestIds.BRING_OWN_KEY_TOGGLE}
        onPress={() => setBringOwnKey(!bringOwnKey)}
      >
        <Text>Bring Your Own Key</Text>
      </TouchableOpacity>

      {/* Audit Logs */}
      <TouchableOpacity
        testID={ManagerTestIds.AUDIT_LOGS_BUTTON}
        onPress={() => navigation.navigate('AuditLogViewer')}
      >
        <History size={18} />
        <Text>View Audit Logs</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
```

## Audit Log Viewer Screen (To Be Created)

```tsx
export default function AuditLogViewerScreen() {
  return (
    <SafeAreaView testID={ManagerTestIds.AUDIT_LOG_SCREEN} className="flex-1 bg-slate-50">
      {/* Back Button */}
      <TouchableOpacity
        testID={ManagerTestIds.BACK_BUTTON}
        onPress={() => navigation.goBack()}
      >
        <ArrowLeft size={24} />
      </TouchableOpacity>

      {/* Filter Button */}
      <TouchableOpacity testID={ManagerTestIds.AUDIT_LOG_FILTER}>
        <Filter size={18} />
      </TouchableOpacity>

      {/* Audit Log Entries */}
      <TouchableOpacity testID={ManagerTestIds.AUDIT_LOG_ENTRY}>
        {/* Log entry content */}
      </TouchableOpacity>
    </SafeAreaView>
  );
}
```

## Navigation Bar (App-Level Component)

```tsx
export default function NavigationBar() {
  return (
    <View testID={ManagerTestIds.NAVIGATION_BAR} className="bg-white border-t border-slate-200">
      <TouchableOpacity
        testID={ManagerTestIds.TAB_DASHBOARD}
        onPress={() => navigation.navigate('Dashboard')}
      >
        <Home size={24} />
        <Text>Dashboard</Text>
      </TouchableOpacity>

      <TouchableOpacity
        testID={ManagerTestIds.TAB_MAP}
        onPress={() => navigation.navigate('LiveMap')}
      >
        <Map size={24} />
        <Text>Map</Text>
      </TouchableOpacity>

      <TouchableOpacity
        testID={ManagerTestIds.TAB_SHIPMENTS}
        onPress={() => navigation.navigate('ShipmentList')}
      >
        <Package size={24} />
        <Text>Shipments</Text>
      </TouchableOpacity>

      <TouchableOpacity
        testID={ManagerTestIds.TAB_EXCEPTIONS}
        onPress={() => navigation.navigate('ExceptionCenter')}
      >
        <AlertTriangle size={24} />
        <Text>Exceptions</Text>
      </TouchableOpacity>

      <TouchableOpacity
        testID={ManagerTestIds.TAB_SETTINGS}
        onPress={() => navigation.navigate('Settings')}
      >
        <Settings size={24} />
        <Text>Settings</Text>
      </TouchableOpacity>
    </View>
  );
}
```

## Alert Components

```tsx
// Success Alert
<View testID={ManagerTestIds.SUCCESS_ALERT}>
  <CheckCircle size={24} color="#10B981" />
  <Text>Operation completed successfully</Text>
</View>

// Error Alert
<View testID={ManagerTestIds.ERROR_ALERT}>
  <AlertCircle size={24} color="#EF4444" />
  <Text>An error occurred. Please try again.</Text>
</View>

// Confirmation Modal
<Modal visible={showConfirmation}>
  <View testID={ManagerTestIds.CONFIRMATION_MODAL}>
    <Text>Are you sure?</Text>
    <TouchableOpacity onPress={handleConfirm}>
      <Text>Confirm</Text>
    </TouchableOpacity>
    <TouchableOpacity onPress={handleCancel}>
      <Text>Cancel</Text>
    </TouchableOpacity>
  </View>
</Modal>
```

## Implementation Priority

### High Priority (Required for Core Tests)
1. ✅ Dashboard screen testID
2. ✅ Navigation bar testIDs (all tabs)
3. ✅ Shipment list screen testID
4. ✅ New shipment button testID
5. ✅ New shipment form testIDs (all inputs)
6. ✅ Exception center screen testID
7. ✅ Exception card testID
8. ✅ Exception detail modal testIDs
9. ✅ Settings screen testID

### Medium Priority (Enhanced Test Coverage)
10. Back button testIDs
11. Alert/Modal testIDs
12. Filter button testIDs
13. Search input testIDs
14. AI configuration testIDs
15. Budget management testIDs
16. Audit log button testID

### Low Priority (Nice-to-Have)
17. Individual KPI card testIDs
18. Shipment card testIDs
19. Active route card testIDs
20. Fraud alert badge testID

## Testing Implementation

After adding test IDs, verify them using Detox's developer tools:

```bash
# Launch app with Detox
npx detox build --configuration android.emu.debug
npx detox test --configuration android.emu.debug --headless false

# In another terminal, view element hierarchy
adb shell uiautomator dump
adb pull /sdcard/window_dump.xml
```

## Checklist

Use this checklist to track implementation progress:

- [ ] DashboardScreen.tsx - Add all test IDs
- [ ] ShipmentListScreen.tsx - Add all test IDs
- [ ] ShipmentNewScreen.tsx - Add all test IDs
- [ ] ExceptionCenterScreen.tsx - Add all test IDs
- [ ] SettingsScreen.tsx - Add all test IDs
- [ ] NavigationBar component - Add all test IDs
- [ ] Create AuditLogViewerScreen.tsx - Add all test IDs
- [ ] Create Alert/Modal components - Add test IDs
- [ ] Verify all test IDs with Detox
- [ ] Run smoke tests - All should pass
- [ ] Run shipment creation tests - All should pass
- [ ] Run fraud alert handling tests - All should pass
- [ ] Run settings management tests - All should pass

## Notes

- All test IDs are defined in `e2e/types.ts` as constants
- Import test IDs: `import { ManagerTestIds } from '../../../e2e/types';`
- Test IDs should be added to the outermost container of each screen
- Interactive elements (buttons, inputs) should have test IDs at their TouchableOpacity/TextInput root
- Modal content should have test IDs on the Modal's child View, not the Modal itself
- For lists, add test ID to individual card items, not the FlatList container
