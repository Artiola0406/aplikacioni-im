import { createContext, type ElementRef, type ReactNode, useContext, useMemo, useRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '@/theme';

export type KeyboardScrollControls = {
  scrollToEnd: (options?: { animated?: boolean }) => void;
  scrollTo: (y: number, animated?: boolean) => void;
};

const KeyboardScrollContext = createContext<KeyboardScrollControls | null>(null);

export function useKeyboardScroll(): KeyboardScrollControls | null {
  return useContext(KeyboardScrollContext);
}

function useDefaultKeyboardOffset(explicit?: number): number {
  const insets = useSafeAreaInsets();
  if (explicit !== undefined) return explicit;
  if (Platform.OS !== 'ios') return 0;
  return insets.top;
}

const keyboardBehavior = Platform.OS === 'ios' ? 'padding' : 'height';

type Props = {
  children: ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
  keyboardVerticalOffset?: number;
  extraBottomInset?: number;
  header?: ReactNode;
  footer?: ReactNode;
  mode?: 'form' | 'modal';
  style?: StyleProp<ViewStyle>;
  scrollViewProps?: Omit<ScrollViewProps, 'children' | 'contentContainerStyle' | 'ref'>;
};

export default function EkraniMeTastiere({
  children,
  contentContainerStyle,
  keyboardVerticalOffset,
  extraBottomInset = 0,
  header,
  footer,
  mode = 'form',
  style,
  scrollViewProps,
}: Props) {
  const scrollRef = useRef<ElementRef<typeof ScrollView>>(null);
  const offset = useDefaultKeyboardOffset(keyboardVerticalOffset);
  const paddingBottom = spacing.xxl + extraBottomInset;

  const scrollControls = useMemo<KeyboardScrollControls>(
    () => ({
      scrollToEnd: options => {
        scrollRef.current?.scrollToEnd(options);
      },
      scrollTo: (y, animated = true) => {
        scrollRef.current?.scrollTo({ y, animated });
      },
    }),
    []
  );

  const scrollContentStyle = useMemo(
    () => [
      mode === 'form' ? styles.scrollForm : styles.scrollModal,
      { paddingBottom },
      contentContainerStyle,
    ],
    [contentContainerStyle, mode, paddingBottom]
  );

  return (
    <KeyboardScrollContext.Provider value={scrollControls}>
      <KeyboardAvoidingView
        behavior={keyboardBehavior}
        style={[styles.flex, style]}
        keyboardVerticalOffset={offset}
      >
        {header ?? null}
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={scrollContentStyle}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
          {...scrollViewProps}
        >
          {children}
        </ScrollView>
        {footer ?? null}
      </KeyboardAvoidingView>
    </KeyboardScrollContext.Provider>
  );
}

type ListaProps = {
  children: ReactNode;
  keyboardVerticalOffset?: number;
  style?: StyleProp<ViewStyle>;
};

/** Mbështjellës i lehtë për FlatList dhe lista të tjera pa ScrollView të brendshëm. */
export function EkraniListaMeTastiere({
  children,
  keyboardVerticalOffset,
  style,
}: ListaProps) {
  const offset = useDefaultKeyboardOffset(keyboardVerticalOffset);

  return (
    <KeyboardAvoidingView
      behavior={keyboardBehavior}
      style={[styles.flex, style]}
      keyboardVerticalOffset={offset}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollForm: { flexGrow: 1, padding: spacing.md },
  scrollModal: { flexGrow: 1, justifyContent: 'flex-end', padding: spacing.md },
});