'use client';
import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { AlertTriangle, TrendingDown, PackageCheck } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import { differenceInDays, isFuture } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';

export function OverviewCards() {
  const firestore = useFirestore();
  const { user } = useUser();
  const inventoryQuery = useMemoFirebase(
    () => (firestore && user ? collection(firestore, 'inventory') : null),
    [firestore, user]
  );
  const { data: inventoryData, isLoading } = useCollection(inventoryQuery);

  const { nearlyExpired, lowStock, wellStocked } = useMemo(() => {
    if (!inventoryData) {
      return { nearlyExpired: null, lowStock: null, wellStocked: [] };
    }

    // --- Nearly Expired Logic ---
    // Find items expiring within 90 days
    const expiringSoon = inventoryData
      .map(item => ({
        ...item,
        expiryDateObj: new Date(item.expiryDate),
      }))
      .filter(item => {
        const daysUntilExpiry = differenceInDays(item.expiryDateObj, new Date());
        return daysUntilExpiry >= 0 && daysUntilExpiry <= 90;
      })
      .sort((a, b) => a.expiryDateObj.getTime() - b.expiryDateObj.getTime());
    
    const nearlyExpired = expiringSoon.length > 0 ? expiringSoon[0] : null;

    // --- Low Stock Logic ---
    // Find items with stock < 10 but > 0, or the lowest stock item if all are above 10
    const sortedByStock = [...inventoryData].sort((a,b) => a.stock - b.stock);
    const runningLow = sortedByStock.find(item => item.stock > 0 && item.stock < 10);
    const lowStock = runningLow || (sortedByStock.length > 0 && sortedByStock[0].stock >= 10 ? sortedByStock[0] : null);


    // --- Well Stocked Logic ---
    const wellStocked = [...inventoryData]
      .sort((a, b) => b.stock - a.stock)
      .slice(0, 3);
      
    return { nearlyExpired, lowStock, wellStocked };
  }, [inventoryData]);

  return (
    <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-3">
      <Card className="border-l-4 border-red-500 group">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Nearly Expired</CardTitle>
          <AlertTriangle className="h-4 w-4 text-red-500 transition-transform group-hover:scale-125" />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
            </div>
          ) : nearlyExpired ? (
            <>
              <div className="text-lg font-bold">{nearlyExpired.medicineName}</div>
              <p className="text-xs text-muted-foreground">Expires: {new Date(nearlyExpired.expiryDate).toLocaleDateString()}</p>
            </>
          ) : (
             <p className="text-sm text-muted-foreground pt-2">No items expiring soon.</p>
          )}
        </CardContent>
      </Card>
      <Card className="border-l-4 border-orange-500 group">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Running Low on Stock</CardTitle>
          <TrendingDown className="h-4 w-4 text-orange-500 transition-transform group-hover:scale-125" />
        </CardHeader>
        <CardContent>
            {isLoading ? (
                <div className="space-y-2">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/4" />
                </div>
            ) : lowStock ? (
                <>
                <div className="text-lg font-bold">{lowStock.medicineName}</div>
                <p className="text-xs text-muted-foreground">{lowStock.stock} left</p>
                </>
            ) : (
                <p className="text-sm text-muted-foreground pt-2">No items in stock.</p>
            )}
        </CardContent>
      </Card>
      <Card className="border-l-4 border-green-500 group">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Well-Stocked</CardTitle>
          <PackageCheck className="h-4 w-4 text-green-500 transition-transform group-hover:scale-125" />
        </CardHeader>
        <CardContent>
            {isLoading ? (
                <div className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                </div>
            ) : wellStocked.length > 0 ? (
                <div className="text-sm font-medium space-y-1">
                    {wellStocked.map(item => (
                        <p key={item.id}>{item.medicineName} ({item.stock} in stock)</p>
                    ))}
                </div>
            ) : (
                 <p className="text-sm text-muted-foreground">No items in inventory.</p>
            )}
        </CardContent>
      </Card>
    </div>
  );
}

    