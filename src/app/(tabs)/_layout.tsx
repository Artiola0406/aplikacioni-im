import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { View } from 'react-native';

import { LoadingState } from '@/components/ui';
import { useAuth } from '@/context/auth-context';
import { useCart } from '@/context/cart-context';
import { useProfile } from '@/hooks/use-profile';
import { TAB_BAR_ICON_SIZE, useCompactChrome } from '@/navigation/useCompactChrome';

export default function TabsLayout() {
  const { tabScreenOptions, theme } = useCompactChrome();
  const { itemCount } = useCart();
  const { isAuthenticated } = useAuth();
  const { isCourier, loading: profileLoading } = useProfile();

  if (profileLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.background }}>
        <LoadingState label="Po ngarkohet…" />
      </View>
    );
  }

  if (isCourier) {
    return <Redirect href="/(courier)/(panel)" />;
  }

  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen
        name="home"
        options={{
          tabBarIcon: ({ color }) => (
            <Ionicons name="home" size={TAB_BAR_ICON_SIZE} color={typeof color === 'string' ? color : theme.primary} />
          ),
          title: 'Menyja',
          tabBarLabel: 'Menyja',
          tabBarAccessibilityLabel: 'Menyja',
        }}
      />
      <Tabs.Screen
        name="offers"
        options={{
          tabBarIcon: ({ color }) => (
            <Ionicons name="pricetag" size={TAB_BAR_ICON_SIZE} color={typeof color === 'string' ? color : theme.primary} />
          ),
          title: 'Ofertat',
          tabBarLabel: 'Ofertat',
          tabBarAccessibilityLabel: 'Ofertat',
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          tabBarIcon: ({ color }) => (
            <Ionicons name="cart" size={TAB_BAR_ICON_SIZE} color={typeof color === 'string' ? color : theme.primary} />
          ),
          title: 'Shporta',
          tabBarLabel: 'Shporta',
          tabBarBadge: isAuthenticated && itemCount > 0 ? itemCount : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.accent, color: theme.onPrimary },
          tabBarAccessibilityLabel: 'Shporta',
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="receipt-outline"
              size={TAB_BAR_ICON_SIZE}
              color={typeof color === 'string' ? color : theme.textSecondary}
            />
          ),
          title: 'Porositë',
          tabBarLabel: 'Porositë',
          tabBarAccessibilityLabel: 'Porositë',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ color }) => (
            <Ionicons name="person" size={TAB_BAR_ICON_SIZE} color={typeof color === 'string' ? color : theme.primary} />
          ),
          title: 'Profili',
          tabBarLabel: 'Profili',
          tabBarAccessibilityLabel: 'Profili',
        }}
      />
    </Tabs>
  );
}