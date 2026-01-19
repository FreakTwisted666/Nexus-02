# SettingsScreen Integration Guide

## Quick Start

### 1. Add to Navigation

Update your app's navigation configuration to include the Settings screen:

```typescript
// apps/manager/App.tsx (or navigation configuration)

import SettingsScreen from './src/screens/SettingsScreen';

// Example with Tabs
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Settings } from 'lucide-react-native';

const Tab = createBottomTabNavigator();

function AppTabs() {
  return (
    <Tab.Navigator>
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ tabBarIcon: ({ color }) => <Home size={24} color={color} /> }}
      />
      <Tab.Screen
        name="LiveMap"
        component={LiveMapScreen}
        options={{ tabBarIcon: ({ color }) => <Map size={24} color={color} /> }}
      />
      <Tab.Screen
        name="AICommand"
        component={AICommandScreen}
        options={{ tabBarIcon: ({ color }) => <MessageSquare size={24} color={color} /> }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color, size }) => <Settings size={size} color={color} strokeWidth={2} />
        }}
      />
    </Tab.Navigator>
  );
}
```

### 2. Replace Mock Data with Convex

Update the `useEffect` in SettingsScreen.tsx to use real Convex queries:

```typescript
// Replace the mock data fetching with:

import { useQuery, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';

export default function SettingsScreen() {
  const router = useRouter();

  // Fetch company info
  const companyInfo = useQuery(api.companies.getByUserId, {
    userId: 'current-user-id', // Get from Clerk auth
  });

  // Fetch cost summary
  const costSummary = useQuery(api.cost_tracking.getCostSummary, {
    companyId: companyInfo?._id,
  });

  // Mutations for saving settings
  const updateAIConfig = useMutation(api.companies.updateAIConfig);
  const updateBudget = useMutation(api.companies.updateBudget);
  const updateAPIKeySettings = useMutation(api.companies.updateAPIKeySettings);
  const rotateAPIKey = useMutation(api.companies.rotateAPIKey);

  // Update handlers to use mutations:
  const handleSaveAIConfig = async () => {
    setSaving(true);
    try {
      await updateAIConfig({
        companyId: companyInfo._id,
        preferredModel: selectedModel,
        temperature,
        maxTokens: parseInt(maxTokens),
      });
      Alert.alert('Success', 'AI configuration saved');
    } catch (error) {
      Alert.alert('Error', 'Failed to save');
    } finally {
      setSaving(false);
    }
  };
}
```

### 3. Add Clerk Authentication

Integrate Clerk for user authentication and role detection:

```typescript
import { useAuth } from '@clerk/clerk-expo';

export default function SettingsScreen() {
  const { userId } = useAuth();

  // Fetch user role
  const user = useQuery(api.users.get, { userId });

  // Determine admin status
  const isAdmin = user?.role === 'admin' || user?.role === 'manager';

  // Update company fetch to use authenticated userId
  const companyInfo = useQuery(api.companies.getByUserId, {
    userId, // From Clerk
  });
}
```

### 4. Register Convex Functions

Ensure the new Convex functions are registered:

```typescript
// convex/companies/index.ts

import { get, getByUserId } from './get';
import { updateAIConfig, updateBudget, updateAPIKeySettings, rotateAPIKey } from './mutations';

export default {
  get,
  getByUserId,
  updateAIConfig,
  updateBudget,
  updateAPIKeySettings,
  rotateAPIKey,
};
```

### 5. Test Navigation

Verify the screen is accessible:

```typescript
// From any screen
import { useRouter } from 'expo-router';

const router = useRouter();

// Navigate to settings
router.push('/Settings');
```

## Environment Setup

Add required environment variables:

```bash
# .env
EXPO_PUBLIC_CONVEX_URL=your-convex-deployment-url
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=your-clerk-key
```

## Required Dependencies

Ensure these packages are installed:

```bash
npm install convex react-native-safe-area-context
npm install lucide-react-native  # Icons
npm install @clerk/clerk-expo    # Authentication
npm install expo-router          # Navigation
```

## Screen Props

The SettingsScreen doesn't require any props:

```typescript
import SettingsScreen from '../screens/SettingsScreen';

<SettingsScreen />
```

## Navigation Stack

If using Expo Router (file-based routing):

```
apps/manager/app/
├── _layout.tsx
├── index.tsx (Dashboard)
├── LiveMap.tsx
├── AICommand.tsx
└── Settings.tsx ← Add this file
```

Create `apps/manager/app/Settings.tsx`:

```typescript
import SettingsScreen from '../src/screens/SettingsScreen';

export default SettingsScreen;
```

## Quick Reference: Screen Sections

| Section | Features | Admin Required |
|---------|----------|----------------|
| AI Configuration | Model selection, temperature, max tokens | No |
| Cost Monitoring | Usage display, budget progress, flow breakdown | No |
| Budget Edit | Edit monthly budget | Yes |
| API Key Status | View current key status | No |
| BYOK Toggle | Enable custom key | No |
| Configure Key | Set custom API key | No |
| Rotate Key | Replace existing key | Yes |
| Company Settings | View company info | No |
| Audit Logs | Navigate to audit viewer | No |

## Next Steps

1. **Replace mock data** with Convex queries (see section 2)
2. **Add authentication** with Clerk (see section 3)
3. **Build audit log viewer** screen
4. **Test all mutations** with real Convex deployment
5. **Add error handling** for network failures
6. **Implement caching** for offline access

## Troubleshooting

### Screen not appearing
- Check navigation configuration
- Verify import path is correct
- Ensure file is in proper directory

### Data not loading
- Verify Convex deployment URL
- Check Convex functions are deployed
- Ensure user has proper permissions

### Admin features not showing
- Verify user role from Clerk
- Check `isAdmin` state is set correctly
- Ensure role is 'admin' or 'manager'

### Save button not working
- Verify mutations are registered in Convex
- Check network connectivity
- Ensure user has write permissions

## Support

For issues or questions:
1. Check `SETTINGS_IMPLEMENTATION.md` for detailed documentation
2. Review Convex logs for mutation/query errors
3. Verify Clerk authentication is working
4. Test with console logs for debugging
