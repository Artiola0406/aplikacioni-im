import { Image } from 'expo-image';
import { StyleSheet, useColorScheme } from 'react-native';

const ILUSTRIMET = {
  offline: {
    light: require('@/assets/illustrations/offline.svg'),
    dark: require('@/assets/illustrations/offline-dark.svg'),
  },
  gabim: {
    light: require('@/assets/illustrations/gabim.svg'),
    dark: require('@/assets/illustrations/gabim-dark.svg'),
  },
  kerkim: {
    light: require('@/assets/illustrations/kerkim.svg'),
    dark: require('@/assets/illustrations/kerkim-dark.svg'),
  },
  'pa-oferta': {
    light: require('@/assets/illustrations/pa-oferta.svg'),
    dark: require('@/assets/illustrations/pa-oferta-dark.svg'),
  },
  'nuk-u-gjet': {
    light: require('@/assets/illustrations/nuk-u-gjet.svg'),
    dark: require('@/assets/illustrations/nuk-u-gjet-dark.svg'),
  },
};

export type EmriIlustrimit = keyof typeof ILUSTRIMET;

type Props = {
  emri: EmriIlustrimit;
};

export default function Ilustrimi({ emri }: Props) {
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';

  return <Image source={ILUSTRIMET[emri][mode]} contentFit="contain" style={styles.image} accessible={false} />;
}

const styles = StyleSheet.create({
  image: { width: 176, height: 140 },
});
