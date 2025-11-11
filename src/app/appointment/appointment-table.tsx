'use client';
import { useState, useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, MoreHorizontal } from 'lucide-react';
import { format } from 'date-fns';

export function AppointmentTable({ onNewAppointment }) {
    const firestore = useFirestore();
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const appointmentsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(
            collection(firestore, 'appointments'),
            orderBy('appointmentDate', 'asc')
        );
    }, [firestore]);

    const { data: appointmentData, isLoading } = useCollection(appointmentsQuery);

    const paginatedAppointments = useMemo(() => {
        if (!appointmentData) return [];
        const startIndex = (currentPage - 1) * itemsPerPage;
        return appointmentData.slice(startIndex, startIndex + itemsPerPage);
    }, [appointmentData, currentPage, itemsPerPage]);

    const totalPages = Math.ceil((appointmentData?.length || 0) / itemsPerPage);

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

    const getStatusVariant = (status: string) => {
        switch (status) {
            case 'scheduled':
                return 'default';
            case 'completed':
                return 'secondary';
            case 'cancelled':
                return 'destructive';
            default:
                return 'outline';
        }
    }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
            <div>
                <CardTitle>Upcoming Appointments</CardTitle>
                <CardDescription>
                A list of all scheduled appointments.
                </CardDescription>
            </div>
            <Button size="sm" className="h-8 gap-1" onClick={onNewAppointment}>
              <PlusCircle className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                New Appointment
              </span>
            </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client Name</TableHead>
              <TableHead>Date & Time</TableHead>
              <TableHead>Remarks</TableHead>
              <TableHead>Status</TableHead>
               <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={5}>
                    <Skeleton className="h-8" />
                  </TableCell>
                </TableRow>
              ))
            )}
            {!isLoading && (!paginatedAppointments || paginatedAppointments.length === 0) && (
                <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                        No appointments scheduled.
                    </TableCell>
                </TableRow>
            )}
            {!isLoading && paginatedAppointments?.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.clientName}</TableCell>
                <TableCell>{item.appointmentDate ? format(item.appointmentDate.toDate(), 'PPP p') : 'N/A'}</TableCell>
                <TableCell>{item.reason}</TableCell>
                <TableCell>
                  <Badge variant={getStatusVariant(item.status)}>{item.status}</Badge>
                </TableCell>
                <TableCell className="text-right">
                    <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                    </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
      <CardFooter>
          <div className="text-xs text-muted-foreground">
            Showing{' '}
            <strong>
                {paginatedAppointments.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}–
                {Math.min(currentPage * itemsPerPage, appointmentData?.length || 0)}
            </strong>{' '}
            of <strong>{appointmentData?.length || 0}</strong> appointments
          </div>
          <div className="ml-auto">
            <Button variant="outline" size="sm" onClick={handlePreviousPage} disabled={currentPage === 1}>Previous</Button>
            <Button variant="outline" size="sm" className="ml-2" onClick={handleNextPage} disabled={currentPage === totalPages}>Next</Button>
          </div>
      </CardFooter>
    </Card>
  );
}
