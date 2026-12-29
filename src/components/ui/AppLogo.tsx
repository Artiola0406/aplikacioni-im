import { Image } from 'expo-image';
import { useColorScheme, type ImageStyle, type StyleProp } from 'react-native';

type Props = {
  size?: number;
  style?: StyleProp<ImageStyle>;
};

export default function AppLogo({ size = 40, style }: Props) {
  const dark = useColorScheme() === 'dark';

  return (
    <Image
      source={
        dark
          ? require('../../../assets/images/logo-dark.png')
          : require('../../../assets/images/logo.png')
      }
      accessibilityLabel="Logoja e Porosia"
      contentFit="contain"
      cachePolicy="memory-disk"
      transition={150}
      style={[{ width: size, height: size }, style]}
    />
  );
}
