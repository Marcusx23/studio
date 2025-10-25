'use client';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, orderBy, query } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

export function StockHistoryTable() {
  const firestore = useFirestore();
  const stockHistoryQuery = useMemoFirebase(
    () => firestore ? query(collection(firestore, 'stock_history'), orderBy('date', 'desc')) : null,
    [firestore]
  );
  const { data: stockHistoryData, isLoading } = useCollection(stockHistoryQuery);

  const getBadgeVariant = (type) => {
    switch (type) {
      case 'stock-in':
        return 'default';
      case 'dispensed':
        return 'destructive';
      case 'adjustment':
        return 'outline';
      default:
        return 'secondary';
    }
  };


  return (
    <Card>
      <CardHeader>
        <CardTitle>Stock History</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Medicine</TableHead>
              <TableHead>Change</TableHead>
              <TableHead>New Total</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Type</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
             {isLoading ? (
                 Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                        <TableCell colSpan={6}>
                            <Skeleton className="h-8" />
                        </TableCell>
                    </TableRow>
                 ))
              ) : (
                stockHistoryData?.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-xs">
                      {entry.date ? new Date(entry.date.seconds * 1000).toLocaleString() : 'N/A'}
                    </TableCell>
                    <TableCell>{entry.medicineName}</TableCell>
                    <TableCell>{entry.quantityChange}</TableCell>
                    <TableCell>{entry.newTotalStock}</TableCell>
                    <TableCell>{entry.user}</TableCell>
                    <TableCell>
                        <Badge variant={getBadgeVariant(entry.type)}>{entry.type}</Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
