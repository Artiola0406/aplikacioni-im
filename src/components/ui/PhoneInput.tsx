import Input from '@/components/ui/Input';
import {
  GJATESIA_TELEFON_KOSOVE,
  pastroNumrinTelefonit,
} from '@/lib/telefoni-kosoves';
import type { ComponentProps } from 'react';

type Props = Omit<ComponentProps<typeof Input>, 'keyboardType' | 'maxLength' | 'onChangeText'> & {
  onChangeText: (digits: string) => void;
};

export default function PhoneInput({ value, onChangeText, ...rest }: Props) {
  return (
    <Input
      {...rest}
      value={value}
      keyboardType="phone-pad"
      maxLength={GJATESIA_TELEFON_KOSOVE}
      textContentType="telephoneNumber"
      autoComplete="tel"
      onChangeText={text => onChangeText(pastroNumrinTelefonit(text))}
    />
  );
}