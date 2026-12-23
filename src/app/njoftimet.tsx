import { Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import EkraniNjoftimet from '@/components/njoftimet/EkraniNjoftimet';
import { useStackScreenOptions } from '@/navigation/useStackScreenOptions';
import { useTheme } from '@/theme';

export default function NjoftimetRoute() {
  const theme = useTheme();
  const stackScreenOptions = useStackScreenOptions();

  return (
    <View style={[styles.shell, { backgroundColor: theme.background }]}>
      <Stack.Screen
        options={{
          ...stackScreenOptions,
          headerShown: true,
          title: 'Njoftimet',
        }}
      />
      <EkraniNjoftimet />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
});