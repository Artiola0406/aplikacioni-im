import { useCallback, useState } from 'react';

import { useAuth } from '@/context/auth-context';

/**
 * Vizitori pa llogari vetëm shfleton; çdo shtim në shportë kalon nga `lejohet`.
 * Sa ngarkohet sesioni, shtimi pret pa e hapur fletën e hyrjes.
 */
export function useKerkohetHyrja() {
  const { isAuthenticated, loading } = useAuth();
  const [fletaEHapur, setFletaEHapur] = useState(false);

  const lejohet = useCallback((): boolean => {
    if (loading) return false;
    if (isAuthenticated) return true;
    setFletaEHapur(true);
    return false;
  }, [isAuthenticated, loading]);

  const mbyllFleten = useCallback(() => setFletaEHapur(false), []);

  return {
    iKycur: isAuthenticated,
    sesioniPoNgarkohet: loading,
    lejohet,
    fletaEHapur,
    mbyllFleten,
  };
}
