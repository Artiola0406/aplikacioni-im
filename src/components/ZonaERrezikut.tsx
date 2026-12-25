import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { fshiLlogarine } from '@/auth/hyrja';
import Button from '@/components/ui/Button';
import { spacing, typography, useTheme } from '@/theme';

type Props = {
  disabled?: boolean;
  onDeletingChange?: (deleting: boolean) => void;
  /** Për panelet me rojë roli: pa këtë, roja e çon përdoruesin te hyrja pas daljes. */
  shkoTeMenyja?: boolean;
};

export default function ZonaERrezikut({
  disabled = false,
  onDeletingChange,
  shkoTeMenyja = false,
}: Props) {
  const theme = useTheme();
  const [deleting, setDeleting] = useState(false);

  async function handleDeleteAccount() {
    setDeleting(true);
    onDeletingChange?.(true);
    try {
      const result = await fshiLlogarine(
        shkoTeMenyja ? () => router.replace('/(tabs)/home') : undefined
      );
      if (!result.ok) {
        Alert.alert('Nuk u fshi llogaria', result.error);
      }
    } finally {
      setDeleting(false);
      onDeletingChange?.(false);
    }
  }

  function handlePress() {
    Alert.alert(
      'Fshi llogarinë',
      'Kjo do të fshijë përgjithmonë llogarinë tënde, profilin dhe të gjitha porositë e tua. Ky veprim nuk kthehet mbrapsht.',
      [
        { text: 'Anulo', style: 'cancel' },
        {
          text: 'Fshi llogarinë',
          style: 'destructive',
          onPress: () => void handleDeleteAccount(),
        },
      ]
    );
  }

  return (
    <View
      style={[styles.dangerZone, { borderTopColor: theme.border }]}
      accessibilityRole="summary"
    >
      <Text style={[styles.dangerTitle, { color: theme.textSecondary }]}>Zona e rrezikut</Text>
      <Button
        title={deleting ? 'Duke fshirë…' : 'Fshi llogarinë'}
        variant="outlineDanger"
        onPress={handlePress}
        loading={deleting}
        disabled={disabled || deleting}
        accessibilityLabel="Fshi llogarinë"
        style={[
          styles.deleteAccountButton,
          { backgroundColor: theme.errorSurface, borderColor: theme.error },
        ]}
        textStyle={{ color: theme.error }}
      />
      <Text style={[styles.dangerHint, { color: theme.textSecondary }]}>
        Llogaria, profili dhe porositë fshihen përgjithmonë. Ky veprim nuk kthehet mbrapsht.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  dangerZone: {
    marginTop: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  dangerTitle: {
    fontSize: typography.size.small,
    fontWeight: typography.weight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  deleteAccountButton: { minHeight: 48 },
  dangerHint: { fontSize: typography.size.caption, lineHeight: 18 },
});
