import { useCallback, useEffect, useState } from 'react';

import { listAvailableProducts } from '@/lib/products';
import type { MenuItem } from '@/types';

export function useProducts() {
  const [products, setProducts] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => {
    setTick(value => value + 1);
  }, []);

  useEffect(() => {
    let aktiv = true;

    async function ngarko() {
      setLoading(true);
      const result = await listAvailableProducts();
      if (!aktiv) return;

      if (result.ok) {
        setProducts(result.items);
        setError(null);
      } else {
        setProducts([]);
        setError(result.message);
      }
      setLoading(false);
    }

    ngarko();
    return () => {
      aktiv = false;
    };
  }, [tick]);

  return { products, loading, error, refetch };
}