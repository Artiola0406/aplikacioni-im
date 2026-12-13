import LoadingState from '@/components/ui/LoadingState';

export default function GjendjaNgarkimi({ label = 'Po ngarkohet...' }: { label?: string }) {
  return <LoadingState label={label} />;
}
