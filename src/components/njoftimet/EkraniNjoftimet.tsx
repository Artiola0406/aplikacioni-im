import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import GjendjaBosh from '@/components/GjendjaBosh';
import Button from '@/components/ui/Button';
import ErrorState from '@/components/ui/ErrorState';
import { useAuth } from '@/context/auth-context';
import { useProfile } from '@/hooks/use-profile';
import { useNjoftimet } from '@/hooks/useNjoftimet';
import { kohaRelativShqip } from '@/lib/njoftimet/koha-relativ';
import { zgjidhRrugenNgaNjoftimi } from '@/lib/njoftimet/navigimi';
import { ikonaPerLlojinNjoftimit, type NjoftimRow } from '@/lib/njoftimet/tipi';
import { radius, spacing, typography, useTheme } from '@/theme';

export default function EkraniNjoftimet() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();
  const { role } = useProfile();
  const { notifications, loading, error, refresh, markRead, markAllRead } = useNjoftimet();
  const [taniMs, setTaniMs] = useState(() => Date.now());
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setTaniMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const hasUnread = notifications.some(n => n.read_at === null);

  const handleMarkAll = useCallback(async () => {
    setMarkingAll(true);
    try {
      await markAllRead();
    } finally {
      setMarkingAll(false);
    }
  }, [markAllRead]);

  const handlePress = useCallback(
    async (item: NjoftimRow) => {
      if (!item.read_at) {
        void markRead(item.id);
      }
      const href = await zgjidhRrugenNgaNjoftimi(item.data, role, isAuthenticated);
      router.push(href as Href);
    },
    [isAuthenticated, markRead, role]
  );

  if (loading && notifications.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (error && notifications.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background, padding: spacing.md }]}>
        <ErrorState message={error} onRetry={refresh} />
      </View>
    );
  }

  return (
    <View style={[styles.shell, { backgroundColor: theme.background, paddingBottom: insets.bottom }]}>
      {hasUnread ? (
        <View style={[styles.markAllBar, { borderBottomColor: theme.border }]}>
          <Button
            title="Shëno të gjitha si të lexuara"
            variant="secondary"
            onPress={() => void handleMarkAll()}
            loading={markingAll}
            disabled={markingAll}
            style={[styles.markAllButton, { backgroundColor: theme.surface }]}
            textStyle={{ color: theme.primary, fontWeight: typography.weight.bold }}
          />
        </View>
      ) : null}

      <FlatList
        data={notifications}
        keyExtractor={item => item.id}
        contentContainerStyle={
          notifications.length === 0 ? styles.listBosh : styles.listContent
        }
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        ListEmptyComponent={
          <GjendjaBosh
            icon="notifications-off-outline"
            title="Nuk ke njoftime"
            description="Kur të ketë përditësime për porositë, do t’i shohësh këtu."
          />
        }
        renderItem={({ item }) => (
          <RreshtiNjoftimit
            item={item}
            taniMs={taniMs}
            onPress={() => void handlePress(item)}
          />
        )}
      />
    </View>
  );
}

function RreshtiNjoftimit({
  item,
  taniMs,
  onPress,
}: {
  item: NjoftimRow;
  taniMs: number;
  onPress: () => void;
}) {
  const theme = useTheme();
  const palexuar = item.read_at === null;
  const ikona = ikonaPerLlojinNjoftimit(item.type);
  const koha = kohaRelativShqip(item.created_at, taniMs);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.rresht,
        {
          backgroundColor: palexuar ? theme.primarySurface : theme.background,
          borderBottomColor: theme.border,
        },
        pressed ? { opacity: 0.92 } : null,
      ]}
      accessibilityRole="button"
    >
      <View style={[styles.ikonaKutia, { backgroundColor: theme.surface }]}>
        <Ionicons name={ikona} size={22} color={theme.primary} />
      </View>
      <View style={styles.permbajtja}>
        <View style={styles.rreshtTitull}>
          <Text
            style={[
              styles.titull,
              { color: theme.text },
              palexuar ? styles.titullBold : null,
            ]}
            numberOfLines={2}
          >
            {item.title}
          </Text>
          {palexuar ? (
            <View style={[styles.pika, { backgroundColor: theme.primary }]} />
          ) : null}
        </View>
        <Text style={[styles.trup, { color: theme.textSecondary }]} numberOfLines={3}>
          {item.body}
        </Text>
        {koha ? (
          <Text style={[styles.koha, { color: theme.textSecondary }]}>{koha}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  markAllBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  markAllButton: { minHeight: 40 },
  listContent: { paddingBottom: spacing.lg },
  listBosh: { flexGrow: 1, justifyContent: 'center', padding: spacing.md },
  rresht: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  ikonaKutia: {
    width: 44,
    height: 44,
    borderRadius: radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permbajtja: { flex: 1, gap: spacing.xxs },
  rreshtTitull: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  titull: {
    flex: 1,
    fontSize: typography.size.body,
    fontWeight: typography.weight.semibold,
  },
  titullBold: { fontWeight: typography.weight.bold },
  pika: {
    width: 8,
    height: 8,
    borderRadius: radius.round,
    marginTop: 6,
  },
  trup: { fontSize: typography.size.small, lineHeight: 20 },
  koha: { fontSize: typography.size.caption, marginTop: spacing.xxs },
});