import { Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import EkraniNjoftimet from '@/components/njoftimet/EkraniNjoftimet';
import { useTheme } from '@/theme';

export default function NjoftimetRoute() {
  const theme = useTheme();

  return (
    <View style={[styles.shell, { backgroundColor: theme.background }]}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Njoftimet',
          headerStyle: { backgroundColor: theme.background },
          headerTintColor: theme.text,
          headerTitleStyle: { color: theme.text },
          headerShadowVisible: false,
        }}
      />
      <EkraniNjoftimet />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
});