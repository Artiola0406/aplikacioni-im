import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import HyrjaForm from '@/auth/hyrja.tsx';
import { useSesioni } from '@/auth/sesioni';
import EkraniHyrjes from '@/components/EkraniHyrjes';
import PostLoginRedirect from '@/components/PostLoginRedirect';
import { Button } from '@/components/ui';
import { spacing } from '@/theme';

export default function LoginScreen() {
  const { session } = useSesioni();
  const { redirect } = useLocalSearchParams<{ redirect?: string | string[] }>();

  if (session) {
    return <PostLoginRedirect redirect={redirect} />;
  }

  return (
    <EkraniHyrjes showLogo title="Mirë se erdhe" subtitle="Hyr për të porositur dhe për të ndjekur porosinë.">
      <View style={styles.actions}>
        <HyrjaForm />
        <Button
          title="Krijo llogari"
          variant="ghost"
          onPress={() => router.replace({ pathname: '/register', params: redirect ? { redirect } : {} })}
        />
        <Button
          title="Vazhdo pa llogari"
          variant="ghost"
          style={styles.plain}
          onPress={() => router.dismissTo('/(tabs)/home')}
        />
      </View>
    </EkraniHyrjes>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.sm },
  plain: { borderWidth: 0 },
});
