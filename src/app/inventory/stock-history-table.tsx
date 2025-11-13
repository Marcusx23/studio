'use client';
import { useMemo, useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, orderBy, query } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function StockHistoryTable() {
  const firestore = useFirestore();
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  const stockHistoryQuery = useMemoFirebase(
    () => firestore ? query(collection(firestore, 'stock_history'), orderBy('date', 'desc')) : null,
    [firestore]
  );
  const { data: stockHistoryData, isLoading } = useCollection(stockHistoryQuery);

  const paginatedData = useMemo(() => {
    if (!stockHistoryData) return [];
    const startIndex = (currentPage - 1) * itemsPerPage;
    return stockHistoryData.slice(startIndex, startIndex + itemsPerPage);
  }, [stockHistoryData, currentPage]);
  
  const totalPages = useMemo(() => {
     if (!stockHistoryData) return 1;
    return Math.ceil(stockHistoryData.length / itemsPerPage);
  }, [stockHistoryData]);

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };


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
                 Array.from({ length: itemsPerPage }).map((_, index) => (
                    <TableRow key={index}>
                        <TableCell colSpan={6}>
                            <Skeleton className="h-8" />
                        </TableCell>
                    </TableRow>
                 ))
              ) : (
                paginatedData?.map((entry) => (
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
               {!isLoading && paginatedData.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center">
                    No stock history found.
                  </TableCell>
                </TableRow>
              )}
          </TableBody>
        </Table>
      </CardContent>
       <CardFooter>
          <div className="text-xs text-muted-foreground">
             Showing{' '}
            <strong>
                {paginatedData.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}–
                {Math.min(currentPage * itemsPerPage, stockHistoryData?.length || 0)}
            </strong>{' '}
            of <strong>{stockHistoryData?.length || 0}</strong> entries
          </div>
          <div className="ml-auto">
            <Button variant="outline" size="sm" onClick={handlePreviousPage} disabled={currentPage === 1}>Previous</Button>
            <Button variant="outline" size="sm" className="ml-2" onClick={handleNextPage} disabled={currentPage === totalPages}>Next</Button>
          </div>
      </CardFooter>
    </Card>
  );
}
