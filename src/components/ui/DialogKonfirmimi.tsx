import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useReduceMotion } from '@/hooks/useReduceMotion';
import { radius, spacing, typography, useTheme } from '@/theme';

import Button from './Button';

type Props = {
  visible: boolean;
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Konfirmim për veprime që nuk kthehen mbrapsht, me stilin e aplikacionit në vend të dritares së telefonit. */
export default function DialogKonfirmimi({
  visible,
  icon,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: Props) {
  const theme = useTheme();
  const reduceMotion = useReduceMotion();

  return (
    <Modal visible={visible} transparent animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={onCancel}>
      <View style={[styles.host, { backgroundColor: theme.scrim }]}>
        <View accessibilityViewIsModal style={[styles.card, { backgroundColor: theme.surface }]}>
          <ScrollView bounces={false} contentContainerStyle={styles.content}>
            <View style={[styles.circle, { backgroundColor: theme.errorSurface }]}>
              <Ionicons name={icon} size={32} color={theme.error} />
            </View>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
              {title}
            </Text>
            <Text style={[styles.message, { color: theme.textSecondary }]}>{message}</Text>
            <Button title={confirmLabel} variant="danger" onPress={onConfirm} style={styles.button} />
            <Button title={cancelLabel} variant="ghost" onPress={onCancel} style={styles.button} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  host: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  card: { width: '100%', maxWidth: 360, maxHeight: '90%', borderRadius: radius.extraLarge },
  content: { padding: spacing.lg, gap: spacing.sm, alignItems: 'center' },
  circle: {
    width: 64,
    height: 64,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: typography.size.subtitle, fontWeight: typography.weight.extraBold, textAlign: 'center' },
  message: { fontSize: typography.size.body, textAlign: 'center', marginBottom: spacing.xs },
  button: { alignSelf: 'stretch' },
});
