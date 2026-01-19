---
description: Create a new screen for Manager or Driver mobile app with NativeWind styling
---

# Mobile Screen Implementation Workflow

Add new screens to the NEXUS Expo mobile apps (Manager or Driver).

## Prerequisites

- Expo dev server running
- NativeWind configured
- Convex provider setup in app

---

## Steps

### 1. Create Screen File

Add new screen in the appropriate app:

```typescript
// apps/manager/app/my-screen.tsx  (or apps/driver/...)
import { Pressable, ScrollView, Text, View } from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronLeft } from "lucide-react-native";
import { useRouter } from "expo-router";

export default function MyScreen() {
    const router = useRouter();

    return (
        <SafeAreaView className="flex-1 bg-zinc-950">
            {/* Header */}
            <View className="flex-row items-center px-4 py-3 border-b border-zinc-800">
                <Pressable onPress={() => router.back()} className="mr-3">
                    <ChevronLeft size={24} color="#fff" />
                </Pressable>
                <Text className="text-xl font-bold text-white">
                    Screen Title
                </Text>
            </View>

            {/* Content */}
            <ScrollView className="flex-1 px-4 py-4">
                {/* Screen content here */}
            </ScrollView>
        </SafeAreaView>
    );
}
```

// turbo

### 2. Add Navigation

Update navigation in layout or add to tab bar if needed:

```typescript
// For tab navigation, update apps/manager/app/(tabs)/_layout.tsx
<Tabs.Screen
    name="my-screen"
    options={{
        title: "My Screen",
        tabBarIcon: ({ color, size }) => <MyIcon size={size} color={color} />,
    }}
/>;
```

### 3. Connect to Convex Data

Add data fetching with real-time subscriptions:

```typescript
export default function MyScreen() {
    const data = useQuery(api.myModule.list, { companyId: "xxx" });
    const createItem = useMutation(api.myModule.create);

    if (data === undefined) {
        return <LoadingSpinner />;
    }

    return (
        <FlatList
            data={data}
            keyExtractor={(item) => item._id}
            renderItem={({ item }) => <ItemCard item={item} />}
        />
    );
}
```

// turbo

### 4. Add Loading & Error States

Implement proper loading and error handling:

```typescript
function LoadingSpinner() {
    return (
        <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#14b8a6" />
        </View>
    );
}

function ErrorState({ message }: { message: string }) {
    return (
        <View className="flex-1 items-center justify-center px-8">
            <AlertCircle size={48} color="#ef4444" />
            <Text className="text-red-500 text-center mt-4">{message}</Text>
        </View>
    );
}
```

### 5. Style with NativeWind

Use consistent design tokens:

```typescript
// Color palette (from tailwind.config.js)
// bg-zinc-950  - Background
// bg-zinc-900  - Card background
// border-zinc-800 - Borders
// text-white   - Primary text
// text-zinc-400 - Secondary text
// bg-teal-500  - Primary accent
// text-teal-400 - Accent text

<View className="bg-zinc-900 rounded-xl p-4 mb-3 border border-zinc-800">
    <Text className="text-white font-semibold">{item.title}</Text>
    <Text className="text-zinc-400 text-sm mt-1">{item.subtitle}</Text>
</View>;
```

### 6. Add Pull-to-Refresh (if applicable)

```typescript
const [refreshing, setRefreshing] = useState(false);

<FlatList
    refreshControl={
        <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
                setRefreshing(true);
                // Convex auto-refreshes, just show indicator briefly
                setTimeout(() => setRefreshing(false), 500);
            }}
            tintColor="#14b8a6"
        />
    }
/>;
```

---

## Verification

- [ ] Screen renders without errors
- [ ] Navigation works correctly
- [ ] Data loads and displays properly
- [ ] Loading states are shown
- [ ] Styling matches design system
- [ ] Works on both iOS and Android
