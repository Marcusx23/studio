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
import { cn } from '@/lib/utils';
import { MoreHorizontal, PlusCircle, Trash, Eye, Pencil } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function RecommendationTable({ appointments, onOpenPrescription, onDeleteAppointment }) {
    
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
        <CardTitle>Recommendation</CardTitle>
        <CardDescription>
          Appointments awaiting recommendation.
        </CardDescription>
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
            {appointments && appointments.length > 0 ? (
                appointments.map(item => (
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
                                <DropdownMenuItem onClick={() => onOpenPrescription(item, 'edit')}>
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    Create
                                </DropdownMenuItem>
                                {item.status === 'completed' ? (
                                    <>
                                        <DropdownMenuItem onClick={() => onOpenPrescription(item, 'view')}>
                                            <Eye className="mr-2 h-4 w-4" />
                                            View
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => onOpenPrescription(item, 'edit')}>
                                            <Pencil className="mr-2 h-4 w-4" />
                                            Edit
                                        </DropdownMenuItem>
                                    </>
                                ) : (
                                    <DropdownMenuItem onClick={() => onOpenPrescription(item, 'edit')}>
                                        <PlusCircle className="mr-2 h-4 w-4" />
                                        Add Recommendation
                                    </DropdownMenuItem>
                                )}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="text-destructive" onClick={() => onDeleteAppointment(item)}>
                                    <Trash className="mr-2 h-4 w-4" />
                                    Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                        </TableCell>
                    </TableRow>
                ))
            ) : (
                <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                        No appointments awaiting recommendation.
                    </TableCell>
                </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
