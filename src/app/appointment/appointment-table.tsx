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
import { useFirestore, useCollection, useMemoFirebase, updateDocumentNonBlocking, deleteDocumentNonBlocking, useUser } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, MoreHorizontal, Pencil, Trash, CheckCircle2, Stethoscope, FileText, Search } from 'lucide-react';
import { format } from 'date-fns';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { NewConsultationDialog } from '../consultation/new-consultation-dialog';
import { Input } from '@/components/ui/input';

export function AppointmentTable({ onNewAppointment, onReschedule, onAddConsultation, onAddRecommendation }) {
    const firestore = useFirestore();
    const { user } = useUser();
    const { toast } = useToast();
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    const [searchTerm, setSearchTerm] = useState('');

    const appointmentsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(
            collection(firestore, 'appointments'),
            orderBy('appointmentDate', 'asc')
        );
    }, [firestore, user]);

    const { data: appointmentData, isLoading } = useCollection(appointmentsQuery);
    
    const filteredAppointments = useMemo(() => {
        if (!appointmentData) return [];
        if (!searchTerm) return appointmentData;

        return appointmentData.filter(appointment => 
            appointment.clientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            appointment.reason?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [appointmentData, searchTerm]);

    const paginatedAppointments = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return filteredAppointments.slice(startIndex, startIndex + itemsPerPage);
    }, [filteredAppointments, currentPage, itemsPerPage]);

    const totalPages = Math.ceil((filteredAppointments?.length || 0) / itemsPerPage);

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

    const handleStatusUpdate = (appointment, status: 'completed' | 'cancelled') => {
        if (!firestore) return;
        const appointmentDocRef = doc(firestore, 'appointments', appointment.id);
        updateDocumentNonBlocking(appointmentDocRef, { status: status });
        toast({
            title: `Appointment ${status.charAt(0).toUpperCase() + status.slice(1)}`,
            description: `Appointment for ${appointment.clientName} has been marked as ${status}.`
        });
    };

    const handleDelete = (appointment) => {
        if (!firestore) return;
        const appointmentDocRef = doc(firestore, 'appointments', appointment.id);
        deleteDocumentNonBlocking(appointmentDocRef);
        toast({
            title: 'Appointment Deleted',
            description: `Appointment for ${appointment.clientName} has been deleted.`,
            variant: 'destructive',
        });
    };


    const getStatusClasses = (status: string) => {
        switch (status) {
            case 'scheduled':
                return 'bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-100';
            case 'completed':
                return 'bg-green-100 text-green-800 border-green-200 hover:bg-green-100';
            case 'cancelled':
                return 'bg-red-100 text-red-800 border-red-200 hover:bg-red-100';
            default:
                return 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-100';
        }
    }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>Upcoming Appointments</CardTitle>
                <CardDescription>
                A list of all scheduled appointments.
                </CardDescription>
            </div>
            <Button size="sm" className="h-8 gap-1" onClick={() => onNewAppointment()}>
              <PlusCircle className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                New Appointment
              </span>
            </Button>
        </div>
         <div className="relative mt-4">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
                type="search"
                placeholder="Search by client name or reason..."
                className="w-full pl-8 sm:w-[300px]"
                value={searchTerm}
                onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1); // Reset to first page on search
                }}
            />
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
                        No appointments found.
                    </TableCell>
                </TableRow>
            )}
            {!isLoading && paginatedAppointments?.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.clientName}</TableCell>
                <TableCell>{item.appointmentDate ? format(item.appointmentDate.toDate(), 'PPP p') : 'N/A'}</TableCell>
                <TableCell>{item.reason}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={cn(getStatusClasses(item.status))}>{item.status}</Badge>
                </TableCell>
                <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          aria-haspopup="true"
                          size="icon"
                          variant="ghost"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Toggle menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => onReschedule(item)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Reschedule
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onAddRecommendation(item)}>
                          <FileText className="mr-2 h-4 w-4" />
                          Add Recommendation
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(item)}>
                          <Trash className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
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
                {Math.min(currentPage * itemsPerPage, filteredAppointments?.length || 0)}
            </strong>{' '}
            of <strong>{filteredAppointments?.length || 0}</strong> appointments
          </div>
          <div className="ml-auto">
            <Button variant="outline" size="sm" onClick={handlePreviousPage} disabled={currentPage === 1}>Previous</Button>
            <Button variant="outline" size="sm" className="ml-2" onClick={handleNextPage} disabled={currentPage === totalPages}>Next</Button>
          </div>
      </CardFooter>
    </Card>
  );
}
