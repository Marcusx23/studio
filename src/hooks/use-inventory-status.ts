'use client';
import { useMemo } from 'react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { differenceInDays } from 'date-fns';

export function useInventoryStatus() {
  const firestore = useFirestore();
  const inventoryQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'inventory') : null),
    [firestore]
  );
  const { data: inventoryData, isLoading } = useCollection(inventoryQuery);

  const inventoryNeedsAttention = useMemo(() => {
    if (!inventoryData) {
      return false;
    }

    const hasNearlyExpired = inventoryData.some(item => {
      const daysUntilExpiry = differenceInDays(new Date(item.expiryDate), new Date());
      return daysUntilExpiry >= 0 && daysUntilExpiry <= 90;
    });

    const hasLowStock = inventoryData.some(item => item.stock > 0 && item.stock < 10);

    return hasNearlyExpired || hasLowStock;
  }, [inventoryData]);

  return { inventoryNeedsAttention, isLoading };
}
