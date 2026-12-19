import { Image } from 'expo-image';
import type { ImageStyle, StyleProp } from 'react-native';

type Props = {
  size?: number;
  style?: StyleProp<ImageStyle>;
};

export default function AppLogo({ size = 40, style }: Props) {
  return (
    <Image
      source={require('../../../assets/images/logo.png')}
      accessibilityLabel="Logoja e Porosia"
      contentFit="contain"
      cachePolicy="memory-disk"
      transition={150}
      style={[{ width: size, height: size }, style]}
    />
  );
}
