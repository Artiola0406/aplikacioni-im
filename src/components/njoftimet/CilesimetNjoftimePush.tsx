import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, Linking, StyleSheet, Switch, View } from 'react-native';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import Button from '@/components/ui/Button';
import ListRow from '@/components/ui/ListRow';
import { useNetworkState } from '@/hooks/use-network-state';
import { useProfileContext } from '@/context/profile-context';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import { dergoNjoftimProveLokal } from '@/lib/njoftimet/lokal-foreground';
import { eshteExpoGo, pushILargetMbeshtetet } from '@/lib/njoftimet/mjedisi';
import { supabase } from '@/lib/supabase';
import { spacing, useTheme } from '@/theme';

type Props = {
  divider?: boolean;
};

/** Vendoset brenda një kartele me rreshta. */
export default function CilesimetNjoftimePush({ divider = false }: Props) {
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

  const { isConnected } = useNetworkState();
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

  const pershkrimi = (() => {
    if (leje === Notifications.PermissionStatus.DENIED) return 'E palejuar nga cilësimet e telefonit';
    if (eshteExpoGo()) return 'Punojnë vetëm në aplikacionin e instaluar';
    if (!pushAktivNePajisje) return 'Vetëm në aplikacionin e instaluar në telefon';
    return 'Për statusin e porosisë';
  })();

  return (
    <View>
      <ListRow
        icon="notifications-outline"
        title="Njoftimet push"
        subtitle={pershkrimi}
        divider={divider}
        trailing={
          <Switch
            value={notificationsEnabled}
            onValueChange={v => void ndryshoAktivizimin(v)}
            disabled={dukeNdryshuar || !profile || !isConnected}
            trackColor={{ false: theme.border, true: theme.success }}
            thumbColor={theme.onPrimary}
            accessibilityLabel="Njoftimet push"
          />
        }
      />

      {leje === Notifications.PermissionStatus.DENIED ? (
        <Button title="Hap Cilësimet" variant="secondary" size="sm" onPress={() => void handleHapCilesimet()} />
      ) : null}

      {__DEV__ ? (
        <Button
          title="Dërgo njoftim provë"
          variant="ghost"
          size="sm"
          onPress={() => void handleProve()}
          loading={proveDukeDerguar}
          disabled={proveDukeDerguar}
          style={styles.prove}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  prove: { marginBottom: spacing.sm },
});
