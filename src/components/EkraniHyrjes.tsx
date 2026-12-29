import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import EkraniMeTastiere from '@/components/EkraniMeTastiere';
import { AppLogo, OfflineBanner } from '@/components/ui';
import { radius, shadows, spacing, typography, useTheme } from '@/theme';

type Props = {
  title: string;
  subtitle?: string;
  showLogo?: boolean;
  children: ReactNode;
};

/** Korniza e përbashkët e hyrjes, regjistrimit dhe rikuperimit të fjalëkalimit. */
export default function EkraniHyrjes({ title, subtitle, showLogo = false, children }: Props) {
  const theme = useTheme();

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/home');
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <EkraniMeTastiere contentContainerStyle={styles.content}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kthehu"
          onPress={goBack}
          style={[styles.back, shadows.small, { backgroundColor: theme.surface }]}
        >
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </Pressable>

        <View style={styles.hero}>
          {showLogo ? <AppLogo size={80} style={styles.logo} /> : null}
          <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>{title}</Text>
          {subtitle ? <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{subtitle}</Text> : null}
        </View>

        <OfflineBanner />
        {children}
      </EkraniMeTastiere>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { flexGrow: 1, padding: spacing.md, gap: spacing.md },
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: { gap: spacing.sm, marginVertical: spacing.sm },
  logo: { alignSelf: 'center' },
  title: { fontSize: typography.size.title, fontWeight: typography.weight.extraBold },
  subtitle: { fontSize: typography.size.body },
});
