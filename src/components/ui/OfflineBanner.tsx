import { useNetworkState } from '@/hooks/use-network-state';

import Banner from './Banner';

export const OFFLINE_ACTION_HINT = 'Ky veprim kërkon lidhje me internetin.';

type Props = {
  /** Kur true, shfaqet gjithmonë banneri (p.sh. ekrani bosh pa cache). */
  forceShow?: boolean;
};

export default function OfflineBanner({ forceShow = false }: Props) {
  const { isConnected } = useNetworkState();

  if (isConnected && !forceShow) {
    return null;
  }

  return (
    <Banner
      variant="offline"
      title="Nuk ka internet"
      message="Kontrollo Wi-Fi ose të dhënat mobile."
    />
  );
}