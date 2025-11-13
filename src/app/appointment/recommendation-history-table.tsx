'use client';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Eye } from 'lucide-react';

export function RecommendationHistoryTable({ appointments, onOpenPrescription }) {

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recommendation History</CardTitle>
        <CardDescription>
          A log of all completed recommendations.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client Name</TableHead>
              <TableHead>Date & Time</TableHead>
              <TableHead>Remarks</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {appointments && appointments.length > 0 ? (
                appointments.map(item => (
                     <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.clientName}</TableCell>
                        <TableCell>{item.appointmentDate ? format(item.appointmentDate.toDate(), 'PPP p') : 'N/A'}</TableCell>
                        <TableCell>{item.reason}</TableCell>
                        <TableCell className="text-right">
                           <Button variant="outline" size="sm" onClick={() => onOpenPrescription(item, 'view')}>
                                <Eye className="mr-2 h-4 w-4" />
                                View
                           </Button>
                        </TableCell>
                    </TableRow>
                ))
            ) : (
                <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                        No recommendation history found.
                    </TableCell>
                </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
