import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';

import { fshiLlogarine } from '@/auth/hyrja';
import Button from '@/components/ui/Button';
import { useNetworkState } from '@/hooks/use-network-state';
import { useTheme } from '@/theme';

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
  const { isConnected } = useNetworkState();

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
    <Button
      title={deleting ? 'Duke fshirë…' : 'Fshi llogarinë'}
      variant="ghost"
      size="sm"
      onPress={handlePress}
      loading={deleting}
      disabled={disabled || deleting || !isConnected}
      style={styles.delete}
      textStyle={{ color: theme.error }}
    />
  );
}

const styles = StyleSheet.create({
  delete: { alignSelf: 'center', borderWidth: 0 },
});
