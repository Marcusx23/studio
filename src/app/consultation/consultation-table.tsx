'use client';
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
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  FileDown,
  MoreHorizontal,
  Pencil,
  PlusCircle,
  Eye,
  Stethoscope,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const consultationData = [
  {
    id: '1',
    clientName: 'John Doe',
    consultationDate: '2023-10-27',
    diagnosis: 'Common Cold',
    medicineGiven: 'Paracetamol',
    quantity: 5,
  },
  {
    id: '2',
    clientName: 'Jane Smith',
    consultationDate: '2023-10-26',
    diagnosis: 'Tension Headache',
    medicineGiven: 'Ibuprofen',
    quantity: 2,
  },
  {
    id: '3',
    clientName: 'John Doe',
    consultationDate: '2023-10-25',
    diagnosis: 'Tension Headache',
    medicineGiven: 'Ibuprofen',
    quantity: 3,
  },
];

const StatCard = ({ title, value }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
         <Stethoscope className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
      </CardContent>
    </Card>
);

export default function ConsultationTable({ onNewConsultation }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
                <div>
                    <CardTitle>Consultation Reports</CardTitle>
                    <CardDescription>
                        A log of all recorded health consultations.
                    </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                     <Button size="sm" className="h-8 gap-1 bg-green-600 hover:bg-green-700" onClick={onNewConsultation}>
                        <PlusCircle className="h-3.5 w-3.5" />
                        <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                            New Consultation
                        </span>
                    </Button>
                    <Button size="sm" variant="outline" className="h-8 gap-1">
                        <FileDown className="h-3.5 w-3.5" />
                        <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                            Export to CSV
                        </span>
                    </Button>
                </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client Name</TableHead>
                  <TableHead>Consultation Date</TableHead>
                  <TableHead>Diagnosis</TableHead>
                  <TableHead>Medicine Given</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {consultationData.map((consultation) => (
                  <TableRow key={consultation.id}>
                    <TableCell className="font-medium">{consultation.clientName}</TableCell>
                    <TableCell>
                      {new Date(consultation.consultationDate).toLocaleDateString()}
                    </TableCell>
                    <TableCell>{consultation.diagnosis}</TableCell>
                    <TableCell>{consultation.medicineGiven}</TableCell>
                    <TableCell>{consultation.quantity}</TableCell>
                    <TableCell>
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
                          <Button
                            variant="ghost"
                            className="w-full justify-start text-sm px-2"
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            View
                          </Button>
                          <Button
                            variant="ghost"
                            className="w-full justify-start text-sm px-2"
                          >
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                          </Button>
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
              Showing <strong>1–{consultationData.length}</strong> of{' '}
              <strong>{consultationData.length}</strong> items
            </div>
            <div className="ml-auto">
              <Button variant="outline" size="sm">Previous</Button>
              <Button variant="outline" size="sm" className="ml-2">Next</Button>
            </div>
          </CardFooter>
        </Card>
      </div>
      <div className="grid grid-cols-1 gap-6 content-start">
        <StatCard title="Total Consultations Today" value="2" />
        <StatCard title="Total Consultations This Week" value="2" />
        <StatCard title="Total Consultations This Month" value="2" />
      </div>
    </div>
  );
}
