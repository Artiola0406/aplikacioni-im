import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import AppHeaderTitle from '@/components/ui/AppHeaderTitle';
import { useTheme } from '@/theme';

export default function AdminPanelTabs() {
  const theme = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.text,
        headerShadowVisible: false,
        headerTitle: () => <AppHeaderTitle logoSize={38} />,
        headerTitleAlign: 'left',
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Paneli',
          tabBarLabel: 'Paneli',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="grid-outline"
              color={typeof color === 'string' ? color : theme.primary}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Porositë',
          tabBarLabel: 'Porositë',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="receipt-outline"
              color={typeof color === 'string' ? color : theme.primary}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="products"
        options={{
          title: 'Produktet',
          tabBarLabel: 'Produktet',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="fast-food-outline"
              color={typeof color === 'string' ? color : theme.primary}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="korrieret"
        options={{
          title: 'Korrierët',
          tabBarLabel: 'Korrierët',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="bicycle-outline"
              color={typeof color === 'string' ? color : theme.primary}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profili',
          tabBarLabel: 'Profili',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="person-outline"
              color={typeof color === 'string' ? color : theme.primary}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}