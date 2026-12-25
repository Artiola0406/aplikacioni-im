import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, Linking, StyleSheet, Switch, Text, View } from 'react-native';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { useProfileContext } from '@/context/profile-context';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import { dergoNjoftimProveLokal } from '@/lib/njoftimet/lokal-foreground';
import { eshteExpoGo, pushILargetMbeshtetet } from '@/lib/njoftimet/mjedisi';
import { supabase } from '@/lib/supabase';
import { spacing, typography, useTheme } from '@/theme';

export default function CilesimetNjoftimePush() {
  const theme = useTheme();
  const { profile, patchProfile } = useProfileContext();
  const [leje, setLeje] = useState<Notifications.PermissionStatus | null>(null);
  const [dukeNdryshuar, setDukeNdryshuar] = useState(false);
  const [proveDukeDerguar, setProveDukeDerguar] = useState(false);

  const lexoLejen = useCallback(async () => {
    const perms = await Notifications.getPermissionsAsync();
    setLeje(perms.status);
  }, []);

  useEffect(() => {
    void (async () => {
      await Promise.resolve();
      await lexoLejen();
    })();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void lexoLejen();
    });
    return () => sub.remove();
  }, [lexoLejen]);

  const pushAktivNePajisje = pushILargetMbeshtetet();
  const notificationsEnabled = profile?.notifications_enabled !== false;

  const ndryshoAktivizimin = useCallback(
    async (vlera: boolean) => {
      if (!profile) return;
      setDukeNdryshuar(true);
      patchProfile({ notifications_enabled: vlera });

      const ktheje = (message: string) => {
        patchProfile({ notifications_enabled: !vlera });
        Alert.alert('Gabim', message);
      };

      await meMbrojtje(
        async () => {
          const { error } = await supabase
            .from('profiles')
            .update({ notifications_enabled: vlera })
            .eq('id', profile.id);
          if (error) ktheje(shpjegoGabiminSupabase(error.message));
        },
        { onGabim: ktheje, onFund: () => setDukeNdryshuar(false) }
      );
    },
    [patchProfile, profile]
  );

  const handleHapCilesimet = useCallback(async () => {
    try {
      await Linking.openSettings();
    } catch {
      Alert.alert('Nuk u hapën cilësimet', 'Hap manualisht cilësimet e telefonit për Porosia.');
    }
  }, []);

  const handleProve = useCallback(async () => {
    setProveDukeDerguar(true);
    try {
      await dergoNjoftimProveLokal();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Nuk u dërgua njoftimi provë.';
      Alert.alert('Gabim', msg);
    } finally {
      setProveDukeDerguar(false);
    }
  }, []);

  const statusiLejes = (() => {
    if (leje === null) return 'Po kontrollohet…';
    if (leje === Notifications.PermissionStatus.GRANTED) return 'E lejuar nga sistemi';
    if (leje === Notifications.PermissionStatus.DENIED) return 'E palejuar nga sistemi';
    return 'Nuk është kërkuar ende';
  })();

  return (
    <Card style={styles.card}>
      <Text style={[styles.heading, { color: theme.text }]}>Njoftime push</Text>

      <View style={styles.rresht}>
        <Text style={[styles.etikete, { color: theme.text }]}>Njoftime push</Text>
        <Switch
          value={notificationsEnabled}
          onValueChange={v => void ndryshoAktivizimin(v)}
          disabled={dukeNdryshuar || !profile}
          trackColor={{ false: theme.border, true: theme.primary }}
          thumbColor={theme.onPrimary}
          accessibilityLabel="Njoftime push"
        />
      </View>

      <Text style={[styles.hint, { color: theme.textSecondary }]}>
        Statusi i lejes së sistemit: {statusiLejes}
      </Text>

      {leje === Notifications.PermissionStatus.DENIED ? (
        <Button
          title="Hap Cilësimet"
          variant="secondary"
          onPress={() => void handleHapCilesimet()}
          style={{ backgroundColor: theme.surface }}
          textStyle={{ color: theme.primary }}
        />
      ) : null}

      {eshteExpoGo() ? (
        <Text style={[styles.expoShënim, { color: theme.textSecondary }]}>
          Në Expo Go njoftimet push nuk mbështeten; punojnë në aplikacionin e instaluar (APK).
        </Text>
      ) : null}

      {!pushAktivNePajisje && !eshteExpoGo() ? (
        <Text style={[styles.hint, { color: theme.textSecondary }]}>
          Për njoftime të largëta përdor aplikacionin e instaluar në telefon fizik.
        </Text>
      ) : null}

      {__DEV__ ? (
        <Button
          title="Dërgo njoftim provë"
          variant="secondary"
          onPress={() => void handleProve()}
          loading={proveDukeDerguar}
          disabled={proveDukeDerguar}
          style={{ backgroundColor: theme.surface, marginTop: spacing.xs }}
          textStyle={{ color: theme.text }}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md, marginBottom: spacing.md },
  heading: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold },
  rresht: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  etikete: { fontSize: typography.size.body, fontWeight: typography.weight.semibold, flex: 1 },
  hint: { fontSize: typography.size.small, lineHeight: 20 },
  expoShënim: { fontSize: typography.size.small, lineHeight: 20 },
});