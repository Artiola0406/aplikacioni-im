// Ky komponent e mbyll sesionin aktual përmes Supabase Auth.
// Gjatë kërkesës çaktivizon butonin dhe shfaq gabimin në shqip.
import { useState } from 'react';
import { Alert, type StyleProp, type ViewStyle } from 'react-native';

import Button from '@/components/ui/Button';
import { dil } from './hyrja';

export default function ButoniDil({
  style,
  confirm = false,
}: {
  style?: StyleProp<ViewStyle>;
  confirm?: boolean;
}) {
  const [submitting, setSubmitting] = useState(false);

  async function handleSignOut() {
    setSubmitting(true);
    try {
      const result = await dil();
      if (!result.ok) {
        Alert.alert('Nuk u çkyçe', result.error);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handlePress() {
    if (!confirm) {
      void handleSignOut();
      return;
    }
    Alert.alert(
      'Je i sigurt?',
      'A dëshironi të dilni nga llogaria?',
      [
        { text: 'Anulo', style: 'cancel' },
        { text: 'Dil', style: 'destructive', onPress: () => void handleSignOut() },
      ]
    );
  }

  return (
    <Button
      title={submitting ? 'Duke dalë…' : 'Dil nga llogaria'}
      onPress={handlePress}
      variant="ghost"
      icon="log-out-outline"
      loading={submitting}
      style={style}
    />
  );
}
