import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { radius, spacing, typography, useTheme } from '@/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';

type Props = {
  visible: boolean;
  /** Ku kthehet klienti pas hyrjes ose regjistrimit. */
  redirect: string;
  onClose: () => void;
};

export default function FletaKerkohetHyrja({ visible, redirect, onClose }: Props) {
  const theme = useTheme();
  const reduceMotion = useReduceMotion();
  const insets = useSafeAreaInsets();

  const hap = (pathname: '/login' | '/register') => {
    onClose();
    router.push({ pathname, params: { redirect } });
  };

  return (
    <Modal visible={visible} transparent animationType={reduceMotion ? 'none' : 'slide'} onRequestClose={onClose}>
      <View style={styles.host}>
        <Pressable
          accessibilityRole="button"
          style={[StyleSheet.absoluteFill, styles.scrim, { backgroundColor: theme.text }]}
          onPress={onClose}
          accessibilityLabel="Mbyll"
        />
        <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
          <ScrollView
            bounces={false}
            contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.md }]}
          >
            <View style={[styles.circle, { backgroundColor: theme.primarySurface }]}>
              <Ionicons name="person" size={32} color={theme.primaryStrong} />
            </View>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
              Hyr për të porositur
            </Text>
            <Text style={[styles.description, { color: theme.textSecondary }]}>
              Menynë mund ta shikosh pa llogari. Për të shtuar në shportë dhe për të porositur duhet të kyçesh.
            </Text>
            <Button title="Hyr" onPress={() => hap('/login')} style={styles.button} />
            <Button title="Krijo llogari" variant="ghost" onPress={() => hap('/register')} style={styles.button} />
            <Pressable onPress={onClose} style={styles.continue} accessibilityRole="button">
              <Text style={[styles.continueText, { color: theme.textSecondary }]}>
                Vazhdo të shikosh menynë
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  host: { flex: 1, justifyContent: 'flex-end' },
  scrim: { opacity: 0.45 },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: radius.extraLarge,
    borderTopRightRadius: radius.extraLarge,
  },
  content: { padding: spacing.md, gap: spacing.sm, alignItems: 'center' },
  circle: {
    width: 64,
    height: 64,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: typography.size.subtitle, fontWeight: typography.weight.extraBold, textAlign: 'center' },
  description: { fontSize: typography.size.body, textAlign: 'center', marginBottom: spacing.xs },
  button: { alignSelf: 'stretch' },
  continue: { minHeight: 44, justifyContent: 'center' },
  continueText: { fontSize: typography.size.small, fontWeight: typography.weight.bold },
});
