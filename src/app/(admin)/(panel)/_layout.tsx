import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { TAB_BAR_ICON_SIZE, useCompactChrome } from '@/navigation/useCompactChrome';

export default function AdminPanelTabs() {
  const { tabScreenOptions, theme } = useCompactChrome();

  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Paneli',
          tabBarLabel: 'Paneli',
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="grid-outline"
              color={typeof color === 'string' ? color : theme.primary}
              size={TAB_BAR_ICON_SIZE}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Porositë',
          tabBarLabel: 'Porositë',
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="receipt-outline"
              color={typeof color === 'string' ? color : theme.primary}
              size={TAB_BAR_ICON_SIZE}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="products"
        options={{
          title: 'Produktet',
          tabBarLabel: 'Produktet',
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="fast-food-outline"
              color={typeof color === 'string' ? color : theme.primary}
              size={TAB_BAR_ICON_SIZE}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="korrieret"
        options={{
          title: 'Korrierët',
          tabBarLabel: 'Korrierët',
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="bicycle-outline"
              color={typeof color === 'string' ? color : theme.primary}
              size={TAB_BAR_ICON_SIZE}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profili',
          tabBarLabel: 'Profili',
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="person-outline"
              color={typeof color === 'string' ? color : theme.primary}
              size={TAB_BAR_ICON_SIZE}
            />
          ),
        }}
      />
    </Tabs>
  );
}