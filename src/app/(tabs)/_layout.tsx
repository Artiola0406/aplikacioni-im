import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import AppHeaderTitle from '@/components/ui/AppHeaderTitle';
import { useCart } from '@/context/cart-context';
import { useProfile } from '@/hooks/use-profile';
import { spacing, useTheme } from '@/theme';

export default function TabsLayout() {
  const theme = useTheme();
  const { itemCount } = useCart();
  const { isCourier, loading: profileLoading } = useProfile();

  if (profileLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.background }}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (isCourier) {
    return <Redirect href="/(courier)/(panel)" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerTitle: () => <AppHeaderTitle logoSize={40} />,
        headerTitleAlign: 'left',
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.text,
        headerShadowVisible: false,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
        },
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarLabelStyle: { marginBottom: spacing.xxs },
        tabBarShowLabel: true,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={typeof color === 'string' ? color : theme.primary} />,
          title: 'Menyja',
          tabBarLabel: 'Menyja',
          tabBarAccessibilityLabel: 'Menyja',
        }}
      />
      <Tabs.Screen
        name="offers"
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="pricetag" size={size} color={typeof color === 'string' ? color : theme.primary} />,
          title: 'Ofertat',
          tabBarLabel: 'Ofertat',
          tabBarAccessibilityLabel: 'Ofertat',
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="cart" size={size} color={typeof color === 'string' ? color : theme.primary} />,
          title: 'Shporta',
          tabBarLabel: 'Shporta',
          tabBarBadge: itemCount > 0 ? itemCount : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.primary, color: theme.onPrimary },
          tabBarAccessibilityLabel: 'Shporta',
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="receipt-outline" size={size} color={typeof color === 'string' ? color : theme.textSecondary} />,
          title: 'Porositë',
          tabBarLabel: 'Porositë',
          tabBarAccessibilityLabel: 'Porositë',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={typeof color === 'string' ? color : theme.primary} />,
          title: 'Profili',
          tabBarLabel: 'Profili',
          tabBarAccessibilityLabel: 'Profili',
        }}
      />
      <Tabs.Screen name="menu" options={{ href: null }} />
    </Tabs>
  );
}
