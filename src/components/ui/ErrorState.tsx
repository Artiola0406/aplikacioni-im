import StateView from './StateView';

type Props = {
  title?: string;
  message?: string;
  onRetry?: () => void;
};

export default function ErrorState({ title = 'Ndodhi një gabim', message, onRetry }: Props) {
  return (
    <StateView
      title={title}
      description={message}
      icon="alert-circle-outline"
      tone="error"
      action={onRetry ? { label: 'Provo përsëri', onPress: onRetry } : undefined}
    />
  );
}
