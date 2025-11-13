'use client';
import { useState, useMemo, useRef } from 'react';
import {
  collection,
  serverTimestamp,
  doc,
  writeBatch
} from 'firebase/firestore';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@/components/ui/dropdown-menu';
import {
  File,
  ListFilter,
  MoreHorizontal,
  PlusCircle,
  Search,
  Trash,
  Pencil,
  Eye,
  FileDown,
  Archive,
  ArchiveRestore,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AddClientDialog } from './add-client-dialog';
import { ViewClientDialog } from './view-client-dialog';
import { DeleteClientDialog } from './delete-client-dialog';
import { useFirestore, useCollection, useMemoFirebase, addDocumentNonBlocking, deleteDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

export default function ClientTable() {
  const [isAddClientOpen, setAddClientOpen] = useState(false);
  const [isEditClientOpen, setEditClientOpen] = useState(false);
  const [isViewClientOpen, setViewClientOpen] = useState(false);
  const [isDeleteClientOpen, setDeleteClientOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [editingClient, setEditingClient] = useState(null);
  const [clientToDelete, setClientToDelete] = useState(null);
  const firestore = useFirestore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [yearFilter, setYearFilter] = useState('');

  const clientsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'clients');
  }, [firestore]);

  const { data: clientsData, isLoading } = useCollection(clientsQuery);
  
  const appointmentsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'appointments') : null, [firestore]);
  const { data: appointmentsData, isLoading: appointmentsLoading } = useCollection(appointmentsQuery);
  
  const consultationsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'consultations') : null, [firestore]);
  const { data: consultationsData, isLoading: consultationsLoading } = useCollection(consultationsQuery);

  const availableYears = useMemo(() => {
    if (!clientsData) return [];
    const years = new Set<string>();
    clientsData.forEach(client => {
      if (client.createdAt?.toDate) {
        years.add(client.createdAt.toDate().getFullYear().toString());
      }
    });
    return Array.from(years).sort((a, b) => parseInt(b) - parseInt(a));
  }, [clientsData]);

  const filteredClients = useMemo(() => {
    if (!clientsData) return [];
    let clients = clientsData;
    
    if (activeTab === 'active') {
        clients = clients.filter(client => client.status === 'active' || !client.status);
    } else if (activeTab === 'archived') {
        clients = clients.filter(client => client.status === 'archived');
    }

    if (yearFilter) {
      clients = clients.filter(client => 
        client.createdAt?.toDate && client.createdAt.toDate().getFullYear().toString() === yearFilter
      );
    }

    if (!clients) return [];
    
    return clients.filter(client =>
        ((client.firstName && client.firstName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (client.lastName && client.lastName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (client.studentNo && client.studentNo.toLowerCase().includes(searchTerm.toLowerCase())))
    );
  }, [clientsData, searchTerm, activeTab, yearFilter]);

  const paginatedClients = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredClients.slice(startIndex, endIndex);
  }, [filteredClients, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredClients.length / itemsPerPage);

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


  const handleViewClient = (client) => {
    setSelectedClient(client);
    setViewClientOpen(true);
  };
  
  const handleEditClient = (client) => {
    setEditingClient(client);
    setEditClientOpen(true);
  };

  const handleDeleteClient = (client) => {
    setClientToDelete(client);
    setDeleteClientOpen(true);
  };

  const handleArchiveClient = (client) => {
    if (!firestore) return;
    const clientDocRef = doc(firestore, 'clients', client.id);
    const newStatus = client.status === 'archived' ? 'active' : 'archived';
    updateDocumentNonBlocking(clientDocRef, { status: newStatus });
    toast({
      title: `Client ${newStatus === 'archived' ? 'Archived' : 'Restored'}`,
      description: `${client.firstName} ${client.lastName} has been ${newStatus === 'archived' ? 'archived' : 'restored'}.`,
    });
  }

  const confirmDelete = () => {
    if (!firestore || !clientToDelete) return;
    const clientDocRef = doc(firestore, 'clients', clientToDelete.id);
    deleteDocumentNonBlocking(clientDocRef);
    toast({
      title: 'Client Deleted',
      description: `${clientToDelete.firstName} ${clientToDelete.lastName} has been deleted.`,
    });
    setDeleteClientOpen(false);
    setClientToDelete(null);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleExportClick = () => {
    if (isLoading || appointmentsLoading || consultationsLoading) {
        toast({
            variant: "default",
            title: "Exporting...",
            description: "Please wait while we gather all the data.",
        });
        return;
    }

    if (!clientsData || clientsData.length === 0) {
      toast({
        variant: "destructive",
        title: "Export Failed",
        description: "No client data to export.",
      });
      return;
    }

    const clientHeaders = [
      "clientId", "lastName", "firstName", "middleName", "category", "subCategory", "studentNo", 
      "gradeLevel", "strand", "section", "schoolLevel", "course",
      "birthday", "age", "height", "weight", "contactNumber", 
      "fatherName", "fatherContact", "motherName", "motherContact", "guardianName", "guardianContact",
      "contactPerson1Name", "contactPerson1Number", "contactPerson2Name", "contactPerson2Number",
      "lastVisit", "createdAt", "status"
    ];

    const appointmentHeaders = ["appointmentDate", "appointmentReason", "appointmentStatus"];
    const consultationHeaders = ["consultationDate", "consultationDiagnosis", "consultationSymptoms", "consultationMedicine", "consultationMedicineQty", "consultationRemarks"];

    const headers = [...clientHeaders, ...appointmentHeaders, ...consultationHeaders];
    const csvRows = [headers.join(',')];

    const clientsWithRelatedData = clientsData.map(client => {
      const relatedAppointments = appointmentsData?.filter(a => a.clientId === client.id) || [];
      const relatedConsultations = consultationsData?.filter(c => c.clientId === client.id) || [];
      return { ...client, relatedAppointments, relatedConsultations };
    });

    clientsWithRelatedData.forEach(client => {
      const clientRowData: {[key: string]: any} = {
          clientId: client.id,
          lastName: client.lastName,
          firstName: client.firstName,
          middleName: client.middleName,
          category: client.category,
          subCategory: client.subCategory,
          studentNo: client.studentNo,
          gradeLevel: client.academics?.gradeLevel,
          strand: client.academics?.strand,
          section: client.academics?.section,
          schoolLevel: client.academics?.schoolLevel,
          course: client.academics?.course,
          birthday: client.birthday,
          age: client.age,
          height: client.height,
          weight: client.weight,
          contactNumber: client.contactNumber,
          fatherName: client.parents?.fatherName,
          fatherContact: client.parents?.fatherContact,
          motherName: client.parents?.motherName,
          motherContact: client.parents?.motherContact,
          guardianName: client.parents?.guardianName,
          guardianContact: client.parents?.guardianContact,
          contactPerson1Name: client.emergencyContacts?.contact1?.name,
          contactPerson1Number: client.emergencyContacts?.contact1?.number,
          contactPerson2Name: client.emergencyContacts?.contact2?.name,
          contactPerson2Number: client.emergencyContacts?.contact2?.number,
          lastVisit: client.lastVisit,
          createdAt: client.createdAt?.toDate ? client.createdAt.toDate().toISOString() : '',
          status: client.status
      };

      const maxRows = Math.max(client.relatedAppointments.length, client.relatedConsultations.length, 1);

      for (let i = 0; i < maxRows; i++) {
        const appointment = client.relatedAppointments[i];
        const consultation = client.relatedConsultations[i];

        const row = headers.map(header => {
            let value;
            if (i === 0 && clientHeaders.includes(header)) {
                 value = clientRowData[header];
            } else if (appointment && appointmentHeaders.includes(header)) {
                 const key = header.replace('appointment', '').toLowerCase();
                 if (key === 'date' && appointment.appointmentDate?.toDate) value = appointment.appointmentDate.toDate().toISOString();
                 else if (key === 'reason') value = appointment.reason;
                 else if (key === 'status') value = appointment.status;
            } else if (consultation && consultationHeaders.includes(header)) {
                const key = header.replace('consultation', '').toLowerCase();
                if (key === 'date' && consultation.dateTime?.toDate) value = consultation.dateTime.toDate().toISOString();
                else if (key === 'diagnosis') value = consultation.diagnosis;
                else if (key === 'symptoms') value = consultation.symptoms?.join('; ');
                else if (key === 'medicine') value = consultation.medicineGiven?.name;
                else if (key === 'medicineqty') value = consultation.medicineGiven?.quantity;
                else if (key === 'remarks') value = consultation.remarks;
            }

            const stringValue = value === null || value === undefined ? '' : String(value);
            return `"${stringValue.replace(/"/g, '""')}"`;
        });
        csvRows.push(row.join(','));
      }
    });

    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'clients_with_history.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: "Export Successful",
      description: `${clientsData.length} clients with their complete history have been exported.`,
    });
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !firestore) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
        const text = e.target?.result;
        if (typeof text !== 'string') return;
        
        const lines = text.split(/\r\n|\n/).filter(line => line);
        if (lines.length <= 1) {
            toast({ variant: 'destructive', title: 'Import Failed', description: 'CSV file is empty or invalid.' });
            return;
        }
        
        const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
        const recordsByClientId: { [key: string]: { client: any, appointments: any[], consultations: any[] } } = {};

        for (let i = 1; i < lines.length; i++) {
            const data = lines[i].split(',').map(d => d.trim().replace(/"/g, ''));
            const record: any = {};
            headers.forEach((header, index) => {
                if (data[index]) record[header] = data[index];
            });

            const clientId = record.clientId || `new-${i}`;

            if (!recordsByClientId[clientId]) {
                recordsByClientId[clientId] = { client: null, appointments: [], consultations: [] };
            }
            
            if (!recordsByClientId[clientId].client && record.lastName) {
                const createdAtDate = record.createdAt ? new Date(record.createdAt) : null;
                const lastVisitDate = record.lastVisit ? new Date(record.lastVisit) : null;
                
                const clientData = {
                    lastName: record.lastName || null,
                    firstName: record.firstName || null,
                    middleName: record.middleName || null,
                    category: record.category || null,
                    subCategory: record.subCategory || null,
                    studentNo: record.studentNo || null,
                    birthday: record.birthday || null,
                    age: record.age ? Number(record.age) : null,
                    height: record.height ? Number(record.height) : null,
                    weight: record.weight ? Number(record.weight) : null,
                    contactNumber: record.contactNumber || null,
                    lastVisit: lastVisitDate && !isNaN(lastVisitDate.getTime()) ? lastVisitDate.toISOString() : null,
                    academics: {
                        schoolLevel: record.schoolLevel || null,
                        gradeLevel: record.gradeLevel || null,
                        strand: record.strand || null,
                        course: record.course || null,
                        section: record.section || null,
                    },
                    parents: {
                        fatherName: record.fatherName || null,
                        fatherContact: record.fatherContact || null,
                        motherName: record.motherName || null,
                        motherContact: record.motherContact || null,
                        guardianName: record.guardianName || null,
                        guardianContact: record.guardianContact || null,
                    },
                     emergencyContacts: {
                        contact1: {
                            name: record.contactPerson1Name || null,
                            number: record.contactPerson1Number || null,
                        },
                        contact2: {
                            name: record.contactPerson2Name || null,
                            number: record.contactPerson2Number || null,
                        }
                    },
                    status: record.status || 'active',
                    createdAt: createdAtDate && !isNaN(createdAtDate.getTime()) ? createdAtDate : serverTimestamp(),
                    updatedAt: serverTimestamp(),
                };
                recordsByClientId[clientId].client = clientData;
            }

            if (record.appointmentDate) {
                const appointmentDate = new Date(record.appointmentDate);
                if (!isNaN(appointmentDate.getTime())) {
                    recordsByClientId[clientId].appointments.push({
                        appointmentDate: appointmentDate,
                        reason: record.appointmentReason || null,
                        status: record.appointmentStatus || 'completed',
                    });
                }
            }

            if (record.consultationDate) {
                const consultationDate = new Date(record.consultationDate);
                if (!isNaN(consultationDate.getTime())) {
                    recordsByClientId[clientId].consultations.push({
                        dateTime: consultationDate,
                        diagnosis: record.consultationDiagnosis || null,
                        symptoms: record.consultationSymptoms?.split(';').map(s => s.trim()) || [],
                        medicineGiven: record.consultationMedicine ? { name: record.consultationMedicine, quantity: Number(record.consultationMedicineQty) || 0 } : null,
                        remarks: record.consultationRemarks || null,
                    });
                }
            }
        }
        
        const existingStudentNos = new Set(clientsData?.map(c => c.studentNo).filter(Boolean));
        let successCount = 0;
        let errorCount = 0;
        let skippedCount = 0;

        toast({
            title: "Importing...",
            description: `Processing records.`,
        });
        
        const batch = writeBatch(firestore);

        for(const clientId in recordsByClientId) {
            const { client, appointments, consultations } = recordsByClientId[clientId];

            if (client) {
                if (client.studentNo && existingStudentNos.has(client.studentNo)) {
                    skippedCount++;
                    continue; // Skip existing client based on student number
                }
                
                try {
                    const newClientRef = doc(collection(firestore, 'clients'));
                    batch.set(newClientRef, client);

                    if(client.studentNo) existingStudentNos.add(client.studentNo);
                    
                    for(const app of appointments) {
                        const newAppRef = doc(collection(firestore, 'appointments'));
                        batch.set(newAppRef, { ...app, clientId: newClientRef.id, clientName: `${client.firstName} ${client.lastName}` });
                    }
                    for(const cons of consultations) {
                        const newConsRef = doc(collection(firestore, 'consultations'));
                        batch.set(newConsRef, { ...cons, clientId: newClientRef.id, clientName: `${client.firstName} ${client.lastName}` });
                    }
                    successCount++;
                } catch (e) {
                    console.error("Failed to batch client record:", e);
                    errorCount++;
                }
            }
        }

        try {
            await batch.commit();
            toast({
                title: "Import Complete",
                description: `${successCount} new clients imported. ${skippedCount} duplicates skipped. ${errorCount} failed.`,
            });
        } catch (e) {
            toast({
                variant: "destructive",
                title: "Import Failed",
                description: "An error occurred during the bulk import process.",
            });
        } finally {
            if(event.target) event.target.value = '';
        }
    };
    reader.readAsText(file);
  };


  return (
    <>
      <Tabs defaultValue="all" onValueChange={setActiveTab}>
        <div className="flex items-center">
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="archived">
              Archived
            </TabsTrigger>
          </TabsList>
          <div className="ml-auto flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1">
                  <ListFilter className="h-3.5 w-3.5" />
                  <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                    Filter
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Filter by Year</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup value={yearFilter} onValueChange={setYearFilter}>
                  {availableYears.map(year => (
                    <DropdownMenuRadioItem key={year} value={year}>
                      {year}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
                {yearFilter && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setYearFilter('')}>
                      Clear Filter
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" variant="outline" className="h-8 gap-1" onClick={handleImportClick}>
              <File className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Import CSV
              </span>
            </Button>
            <Button size="sm" variant="outline" className="h-8 gap-1" onClick={handleExportClick}>
              <FileDown className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Export to CSV
              </span>
            </Button>
            <input 
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept=".csv"
            />
            <Button
              size="sm"
              className="h-8 gap-1"
              onClick={() => {
                setEditingClient(null);
                setAddClientOpen(true);
              }}
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Add Client
              </span>
            </Button>
          </div>
        </div>
        <TabsContent value={activeTab}>
          <Card>
            <CardHeader>
              <CardTitle>Client Management</CardTitle>
              <CardDescription>
                Manage your clients and view their details.
              </CardDescription>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search by name or student number..."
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
                    <TableHead>Last Name</TableHead>
                    <TableHead>First Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Date Created</TableHead>
                    <TableHead>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(isLoading || appointmentsLoading || consultationsLoading) && (
                     Array.from({ length: itemsPerPage }).map((_, index) => (
                        <TableRow key={index}>
                            <TableCell colSpan={5}>
                                <Skeleton className="h-8" />
                            </TableCell>
                        </TableRow>
                     ))
                  )}
                  {!isLoading && !appointmentsLoading && !consultationsLoading && paginatedClients.map((client) => (
                    <TableRow key={client.id}>
                      <TableCell>{client.lastName}</TableCell>
                      <TableCell>{client.firstName}</TableCell>
                      <TableCell>{client.category}</TableCell>
                      <TableCell>
                        {client.createdAt?.toDate ? client.createdAt.toDate().toLocaleDateString() : 'N/A'}
                      </TableCell>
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
                            <DropdownMenuItem onClick={() => handleViewClient(client)}>
                                <Eye className="mr-2 h-4 w-4"/>
                                View
                            </DropdownMenuItem>
                             <DropdownMenuItem onClick={() => handleEditClient(client)}>
                                <Pencil className="mr-2 h-4 w-4"/>
                                Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleArchiveClient(client)}>
                                {client.status === 'archived' ? (
                                    <ArchiveRestore className="mr-2 h-4 w-4"/>
                                ) : (
                                    <Archive className="mr-2 h-4 w-4"/>
                                )}
                                {client.status === 'archived' ? 'Unarchive' : 'Archive'}
                            </DropdownMenuItem>
                             <DropdownMenuItem className="text-destructive hover:bg-destructive hover:text-destructive-foreground focus:bg-destructive focus:text-destructive-foreground" onClick={() => handleDeleteClient(client)}>
                                <Trash className="mr-2 h-4 w-4"/>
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
                    {paginatedClients.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}–
                    {Math.min(currentPage * itemsPerPage, filteredClients.length)}
                </strong>{' '}
                of <strong>{filteredClients.length}</strong> items
              </div>
              <div className="ml-auto">
                <Button variant="outline" size="sm" onClick={handlePreviousPage} disabled={currentPage === 1}>Previous</Button>
                <Button variant="outline" size="sm" className="ml-2" onClick={handleNextPage} disabled={currentPage === totalPages}>Next</Button>
              </div>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>
      <AddClientDialog open={isAddClientOpen} onOpenChange={setAddClientOpen} client={null} allClients={clientsData}/>
      {editingClient && <AddClientDialog open={isEditClientOpen} onOpenChange={setEditClientOpen} client={editingClient} allClients={clientsData} />}
      {selectedClient && <ViewClientDialog open={isViewClientOpen} onOpenChange={setViewClientOpen} client={selectedClient} />}
      {clientToDelete && (
        <DeleteClientDialog
          open={isDeleteClientOpen}
          onOpenChange={setDeleteClientOpen}
          onConfirm={confirmDelete}
          clientName={`${clientToDelete.firstName} ${clientToDelete.lastName}`}
        />
      )}
    </>
  );
}
