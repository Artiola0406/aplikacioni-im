import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth-context';
import { RESTAURANT, RESTAURANT_ID, formatMoney } from '@/data/restaurant-config';
import { restaurants } from '@/data/restaurants';

export default function HomeScreen() {
  const { isAuthenticated, userEmail } = useAuth();
  const restaurant = restaurants[0];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.greeting}>
          {isAuthenticated ? `Mirë se erdhe${userEmail ? ` 👋` : ''}` : 'Mirë se erdhe'}
        </Text>
        <Text style={styles.subtitle}>Porosit nga {RESTAURANT.name} — dorëzim me para në dorë</Text>

        <Pressable style={styles.heroCard} onPress={() => router.push('/(tabs)/menu')}>
          <Image source={{ uri: restaurant.image }} style={styles.heroImage} contentFit="cover" />
          <View style={styles.heroOverlay} />
          <View style={styles.heroText}>
            <Text style={styles.heroName}>{restaurant.name}</Text>
            <Text style={styles.heroMeta}>
              ★ {restaurant.rating} · {restaurant.etaMinutes} · Dërgesa {formatMoney(restaurant.deliveryFeeCents)}
            </Text>
            <Text style={styles.cta}>Shiko menynë →</Text>
          </View>
        </Pressable>

        <View style={styles.quickRow}>
          <Pressable style={styles.quickBtn} onPress={() => router.push('/(tabs)/menu')}>
            <Text style={styles.quickEmoji}>🍽️</Text>
            <Text style={styles.quickLabel}>Menyja</Text>
          </Pressable>
          <Pressable style={styles.quickBtn} onPress={() => router.push('/(tabs)/cart')}>
            <Text style={styles.quickEmoji}>🛒</Text>
            <Text style={styles.quickLabel}>Shporta</Text>
          </Pressable>
          <Pressable style={styles.quickBtn} onPress={() => router.push('/(tabs)/orders')}>
            <Text style={styles.quickEmoji}>📦</Text>
            <Text style={styles.quickLabel}>Porositë</Text>
          </Pressable>
        </View>

        {!isAuthenticated ? (
          <Pressable style={styles.loginBanner} onPress={() => router.push('/login')}>
            <Text style={styles.loginBannerText}>Hyr për të porositur dhe ndjekur statusin</Text>
          </Pressable>
        ) : null}

        <Pressable
          style={styles.altLink}
          onPress={() => router.push({ pathname: '/restaurant/[id]', params: { id: RESTAURANT_ID } })}
        >
          <Text style={styles.altLinkText}>Pamje klasike e restorantit</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F4F6' },
  content: { paddingHorizontal: 18, paddingTop: 24, paddingBottom: 110 },
  greeting: { fontSize: 28, fontWeight: '800', color: '#111827' },
  subtitle: { color: '#6B7280', marginTop: 6, marginBottom: 18 },
  heroCard: { borderRadius: 24, overflow: 'hidden', minHeight: 200, marginBottom: 18 },
  heroImage: { ...StyleSheet.absoluteFill },
  heroOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.35)' },
  heroText: { padding: 18, justifyContent: 'flex-end', flex: 1, minHeight: 200 },
  heroName: { color: '#fff', fontSize: 30, fontWeight: '800' },
  heroMeta: { color: '#fff', marginTop: 6, opacity: 0.95 },
  cta: { color: '#FFE8DC', marginTop: 12, fontWeight: '800' },
  quickRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  quickBtn: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
  },
  quickEmoji: { fontSize: 22 },
  quickLabel: { marginTop: 6, fontWeight: '700', color: '#111827' },
  loginBanner: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  loginBannerText: { color: '#fff', fontWeight: '700', textAlign: 'center' },
  altLink: { alignItems: 'center', paddingVertical: 8 },
  altLinkText: { color: '#EE6C3A', fontWeight: '700' },
});