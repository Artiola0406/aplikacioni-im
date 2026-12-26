import { StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography, useTheme } from '@/theme';

type Props = {
  steps: readonly string[];
  currentIndex: number;
  showLabels?: boolean;
};

export default function ProgressSteps({ steps, currentIndex, showLabels = false }: Props) {
  const theme = useTheme();

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Hapi ${currentIndex + 1} nga ${steps.length}: ${steps[currentIndex] ?? ''}`}
      style={styles.row}
    >
      {steps.map((step, index) => (
        <View key={step} style={styles.step}>
          <View
            style={[
              styles.bar,
              { backgroundColor: index <= currentIndex ? theme.primaryStrong : theme.surfaceMuted },
            ]}
          />
          {showLabels ? (
            <Text
              style={[
                styles.label,
                index === currentIndex
                  ? [styles.current, { color: theme.primaryStrong }]
                  : { color: theme.textSecondary },
              ]}
            >
              {step}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  step: { flex: 1, gap: spacing.xs },
  bar: { height: 6, borderRadius: radius.round },
  label: { textAlign: 'center', fontSize: typography.size.caption },
  current: { fontWeight: typography.weight.bold },
});
