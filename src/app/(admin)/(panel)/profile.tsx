import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import ButoniDil from '@/auth/ButoniDil';
import KartaLlogarise from '@/components/KartaLlogarise';
import CilesimetNjoftimePush from '@/components/njoftimet/CilesimetNjoftimePush';
import { Card, ListRow, OfflineBanner } from '@/components/ui';
import ZonaERrezikut from '@/components/ZonaERrezikut';
import { useAuth } from '@/context/auth-context';
import { useProfile } from '@/hooks/use-profile';
import { hapPolitikenEPrivatesise } from '@/lib/legal/hapPolitiken';
import { spacing, useTheme } from '@/theme';

export default function AdminProfileScreen() {
  const theme = useTheme();
  const { userEmail } = useAuth();
  const { profile } = useProfile();

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <OfflineBanner />
        <KartaLlogarise name={profile?.full_name ?? ''} email={userEmail} roleLabel="Administrator" />
        <Card style={styles.rows}>
          <CilesimetNjoftimePush />
          <ListRow
            divider
            icon="storefront-outline"
            title="Kthehu te aplikacioni i klientit"
            onPress={() => router.push('/(tabs)/home')}
          />
          <ListRow
            divider
            icon="shield-checkmark-outline"
            title="Politika e privatësisë"
            onPress={() => void hapPolitikenEPrivatesise()}
          />
        </Card>
        <ButoniDil confirm />
        <ZonaERrezikut shkoTeMenyja />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flexGrow: 1, padding: spacing.md, gap: spacing.md },
  rows: { paddingVertical: 0 },
});
