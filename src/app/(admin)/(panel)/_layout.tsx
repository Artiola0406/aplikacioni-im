import { Tabs } from 'expo-router';
import { Text } from 'react-native';

export default function AdminPanelTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        tabBarActiveTintColor: '#111827',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: { height: 72, paddingBottom: 10 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Paneli', tabBarLabel: 'Paneli', tabBarIcon: () => <Text>📊</Text> }} />
      <Tabs.Screen
        name="products"
        options={{ title: 'Produktet', tabBarLabel: 'Produktet', tabBarIcon: () => <Text>🍔</Text> }}
      />
      <Tabs.Screen
        name="shto-produkt"
        options={{ title: 'Shto produkt', tabBarLabel: 'Shto', tabBarIcon: () => <Text>➕</Text> }}
      />
      <Tabs.Screen
        name="orders"
        options={{ title: 'Porositë', tabBarLabel: 'Porositë', tabBarIcon: () => <Text>📦</Text> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profili', tabBarLabel: 'Profili', tabBarIcon: () => <Text>👤</Text> }}
      />
    </Tabs>
  );
}