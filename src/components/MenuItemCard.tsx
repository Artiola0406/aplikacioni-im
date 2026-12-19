import { Pressable, StyleSheet, Text, View } from 'react-native';

import FotoProdukti from '@/components/FotoProdukti';
import { formatMoney } from '@/lib/money';
import { radius, shadows, spacing, typography, useTheme } from '@/theme';
import type { MenuItem } from '@/types';

type Props = {
  item: MenuItem;
  onAdd: (item: MenuItem) => void;
  onPress?: () => void;
};

export default function MenuItemCard({ item, onAdd, onPress }: Props) {
  const theme = useTheme();
  const CardWrapper = onPress ? Pressable : View;

  return (
    <CardWrapper style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]} onPress={onPress}>
      <FotoProdukti
        variant="miniature"
        madhesiaFoto="thumb"
        recyclingKey={item.id}
        emriProduktit={item.name}
        imageUrl={item.imageUrl || item.image}
        style={styles.image}
        iconSize={32}
      />
      <View style={styles.info}>
        <View style={styles.row}>
          <Text style={[styles.name, { color: theme.text }]}>{item.name}</Text>
          {item.tag ? <Text style={[styles.tag, { backgroundColor: theme.primarySurface, color: theme.primary }]}>{item.tag}</Text> : null}
        </View>
        <Text style={[styles.description, { color: theme.textSecondary }]}>{item.description}</Text>
        <View style={styles.row}>
          <Text style={[styles.price, { color: theme.text }]}>{formatMoney(item.priceCents)}</Text>
          <Pressable onPress={() => onAdd(item)} style={[styles.addButton, { backgroundColor: theme.primary }]}>
            <Text style={[styles.addText, { color: theme.onPrimary }]}>+ Shto</Text>
          </Pressable>
        </View>
      </View>
    </CardWrapper>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.large,
    padding: spacing.sm,
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
    ...shadows.small,
  },
  image: { width: 88 },
  info: { flex: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 17, fontWeight: '700', maxWidth: '65%' },
  tag: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.round, fontSize: typography.size.caption, fontWeight: '700', overflow: 'hidden' },
  description: { fontSize: typography.size.caption, marginTop: spacing.xs, marginBottom: spacing.sm },
  price: { fontSize: 18, fontWeight: '800' },
  addButton: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.round },
  addText: { fontWeight: '700' },
});
