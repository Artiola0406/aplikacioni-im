import ErrorState from '@/components/ui/ErrorState';

type Props = {
  message?: string;
  onRetry?: () => void;
};

export default function GjendjaGabim({ message, onRetry }: Props) {
  return <ErrorState title="Diçka shkoi keq" message={message} onRetry={onRetry} />;
}
