import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSesioni } from '@/auth/sesioni';
import { useNjoftimet } from '@/hooks/useNjoftimet';
import { radius, spacing, typography, useTheme } from '@/theme';

export default function ZileNjoftimet() {
  const theme = useTheme();
  const { user, loading } = useSesioni();
  const { unreadCount } = useNjoftimet();

  if (loading || !user) return null;

  const shfaqBadge = unreadCount > 0;
  const label = shfaqBadge
    ? unreadCount > 9
      ? '9+'
      : String(unreadCount)
    : null;

  return (
    <Pressable
      onPress={() => router.push('/njoftimet' as Href)}
      style={({ pressed }) => [styles.butoni, pressed ? { opacity: 0.85 } : null]}
      accessibilityRole="button"
      accessibilityLabel={`Njoftimet${shfaqBadge ? `, ${unreadCount} të palexuara` : ''}`}
      hitSlop={8}
    >
      <Ionicons name="notifications-outline" size={24} color={theme.text} />
      {label ? (
        <View style={[styles.badge, { backgroundColor: theme.primaryStrong }]}>
          <Text style={[styles.badgeText, { color: theme.onPrimaryStrong }]}>{label}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  butoni: {
    padding: spacing.xxs,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: -2,
    minWidth: 18,
    minHeight: 18,
    borderRadius: radius.round,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: typography.size.caption,
    fontWeight: typography.weight.bold,
  },
});