import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';

import EmptyState from '@/components/ui/EmptyState';

type Props = {
  icon?: ComponentProps<typeof Ionicons>['name'];
  title: string;
  description?: string;
  buttonText?: string;
  onPress?: () => void;
};

export default function GjendjaBosh({
  icon = 'cube-outline',
  title,
  description,
  buttonText,
  onPress,
}: Props) {
  return <EmptyState icon={icon} title={title} description={description} buttonText={buttonText} onPress={onPress} />;
}
