import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useCart } from '@/context/cart-context';
import { useProfile } from '@/hooks/use-profile';

export default function TabsLayout() {
  const { itemCount } = useCart();
  const { isCourier, loading: profileLoading } = useProfile();

  if (profileLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#EE6C3A" />
      </View>
    );
  }

  if (isCourier) {
    return <Redirect href="/(courier)/(panel)" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          height: 86,
          paddingTop: 10,
          paddingBottom: 18,
          position: 'absolute',
          left: 14,
          right: 14,
          bottom: 12,
          elevation: 8,
          shadowColor: '#000',
          shadowOpacity: 0.08,
          shadowRadius: 12,
          borderTopWidth: 0,
        },
        tabBarActiveTintColor: '#111827',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={typeof color === 'string' ? color : '#111827'} />,
          tabBarAccessibilityLabel: 'Home',
        }}
      />
      <Tabs.Screen
        name="offers"
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="pricetag" size={size} color={typeof color === 'string' ? color : '#111827'} />,
          tabBarAccessibilityLabel: 'Oferta',
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="cart" size={size} color={typeof color === 'string' ? color : '#111827'} />,
          tabBarBadge: itemCount > 0 ? itemCount : undefined,
          tabBarBadgeStyle: { backgroundColor: '#EE6C3A', color: '#fff' },
          tabBarAccessibilityLabel: 'Shporta',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={typeof color === 'string' ? color : '#111827'} />,
          tabBarAccessibilityLabel: 'Profili',
        }}
      />
      <Tabs.Screen name="menu" options={{ href: null }} />
      <Tabs.Screen name="orders" options={{ href: null }} />
    </Tabs>
  );
}
