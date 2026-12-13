import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

const LOGO_SOURCE = require('../../assets/images/logo.png.png');

type Props = {
  size?: number;
  style?: StyleProp<ViewStyle>;
};

export default function AppLogo({ size = 40, style }: Props) {
  return (
    <View style={[styles.wrap, { width: size, height: size }, style]}>
      <Image source={LOGO_SOURCE} style={{ width: size, height: size }} contentFit="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});