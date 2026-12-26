import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { TAB_BAR_ICON_SIZE, useCompactChrome } from '@/navigation/useCompactChrome';

export default function CourierPanelLayout() {
  const { tabScreenOptions, theme } = useCompactChrome();

  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Porositë',
          tabBarLabel: 'Porositë',
          tabBarAccessibilityLabel: 'Porositë',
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
        name="profile"
        options={{
          title: 'Profili',
          tabBarLabel: 'Profili',
          tabBarAccessibilityLabel: 'Profili',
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
