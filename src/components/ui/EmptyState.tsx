import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import StateView from './StateView';

type Props = {
  title: string;
  description?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  buttonText?: string;
  onPress?: () => void;
};

export default function EmptyState({
  title,
  description,
  icon = 'file-tray-outline',
  buttonText,
  onPress,
}: Props) {
  return (
    <StateView
      title={title}
      description={description}
      icon={icon}
      action={buttonText && onPress ? { label: buttonText, onPress } : undefined}
    />
  );
}
