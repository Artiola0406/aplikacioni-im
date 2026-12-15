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
      variant="warning"
      title="Pa lidhje interneti"
      message="Disa funksione mund të mos punojnë pa internet."
    />
  );
}