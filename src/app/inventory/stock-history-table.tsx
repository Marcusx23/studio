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

const stockHistoryData = [
  {
    id: '1',
    date: '2025-10-01T17:00:00Z',
    medicineName: 'Paracetamol',
    quantityAdded: '+100',
    newTotalStock: 100,
    user: 'Admin User',
  },
];

export function StockHistoryTable() {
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
              <TableHead>Qty</TableHead>
              <TableHead>New Total</TableHead>
              <TableHead>User</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stockHistoryData.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell className="text-xs">
                  {new Date(entry.date).toLocaleString()}
                </TableCell>
                <TableCell>{entry.medicineName}</TableCell>
                <TableCell>{entry.quantityAdded}</TableCell>
                <TableCell>{entry.newTotalStock}</TableCell>
                <TableCell>{entry.user}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
