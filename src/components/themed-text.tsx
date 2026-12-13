import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { fonts, type ThemeColor, typography, useTheme } from '@/theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return (
    <Text
      style={[
        { color: theme[themeColor ?? 'text'] },
        type === 'default' && styles.default,
        type === 'title' && styles.title,
        type === 'small' && styles.small,
        type === 'smallBold' && styles.smallBold,
        type === 'subtitle' && styles.subtitle,
        type === 'link' && styles.link,
        type === 'linkPrimary' && [styles.linkPrimary, { color: theme.primary }],
        type === 'code' && [
          styles.code,
          { fontFamily: fonts?.mono, fontWeight: Platform.select({ android: 700 }) ?? 500 },
        ],
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  small: {
    fontSize: typography.size.small,
    lineHeight: 20,
    fontWeight: typography.weight.medium,
  },
  smallBold: {
    fontSize: typography.size.small,
    lineHeight: 20,
    fontWeight: typography.weight.bold,
  },
  default: {
    fontSize: typography.size.body,
    lineHeight: 24,
    fontWeight: typography.weight.medium,
  },
  title: {
    fontSize: typography.size.display,
    fontWeight: typography.weight.semibold,
    lineHeight: 52,
  },
  subtitle: {
    fontSize: typography.size.title,
    lineHeight: 44,
    fontWeight: typography.weight.semibold,
  },
  link: {
    lineHeight: 30,
    fontSize: typography.size.small,
  },
  linkPrimary: {
    lineHeight: 30,
    fontSize: typography.size.small,
  },
  code: {
    fontSize: typography.size.caption,
  },
});
