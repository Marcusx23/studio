'use client';
import { useState, useMemo, useRef, useEffect } from 'react';
import {
  collection,
  serverTimestamp,
  doc,
  writeBatch,
  query,
  getDocs,
  limit,
  startAfter,
  orderBy,
  where,
  endBefore,
  limitToLast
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
import { useFirestore, addDocumentNonBlocking, deleteDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';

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
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [clientsData, setClientsData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // This will fetch all clients once for the AddClientDialog to check duplicates.
  // This is still not ideal for very large datasets but better than a real-time listener.
  const [allClientsForDialog, setAllClientsForDialog] = useState<any[]>([]);
  useEffect(() => {
    if(!firestore) return;
    const fetchAllClients = async () => {
        const clientsColl = collection(firestore, 'clients');
        const snapshot = await getDocs(clientsColl);
        const clients = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setAllClientsForDialog(clients);
    }
    fetchAllClients();
  }, [firestore, isAddClientOpen]); // Re-fetch when add dialog opens

  useEffect(() => {
    if (!firestore) return;
    setIsLoading(true);

    let statusFilter: any[] = [];
    if (activeTab === 'active') {
        statusFilter = ['active'];
    } else if (activeTab === 'archived') {
        statusFilter = ['archived'];
    } else {
        statusFilter = ['active', 'archived', '', null]; // include those without status field
    }

    const clientsColl = collection(firestore, 'clients');
    // Firestore 'in' queries are limited to 10 items. We can query for 'active' and 'archived' separately and merge.
    // Or, for 'all', we might just not apply a filter if we want truly all.
    // Let's assume we want to filter by status on the client for 'all' to avoid complex queries.
    const q = activeTab === 'all' 
        ? query(clientsColl) 
        : query(clientsColl, where('status', '==', activeTab));
    
    getDocs(q).then(snapshot => {
        let clients = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        if (searchTerm) {
             clients = clients.filter(client =>
                ((client.firstName && client.firstName.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (client.lastName && client.lastName.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (client.studentNo && client.studentNo.toLowerCase().includes(searchTerm.toLowerCase())))
            );
        }
        setClientsData(clients);
        setIsLoading(false);
        setCurrentPage(1); // Reset to first page
    }).catch(err => {
        console.error("Error fetching clients:", err);
        setIsLoading(false);
    });

  }, [firestore, activeTab, searchTerm]);
  
  const totalPages = Math.ceil(clientsData.length / itemsPerPage);

  const paginatedClients = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return clientsData.slice(startIndex, startIndex + itemsPerPage);
  }, [clientsData, currentPage, itemsPerPage]);

  const handlePreviousPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };
  
  const handleNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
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
    setClientsData(prev => prev.filter(c => c.id !== client.id)); // Optimistically update UI
  }

  const handleArchiveSelected = async () => {
    if (!firestore || selectedClients.length === 0) return;

    const batch = writeBatch(firestore);
    selectedClients.forEach(clientId => {
        const clientDocRef = doc(firestore, 'clients', clientId);
        batch.update(clientDocRef, { status: 'archived' });
    });

    try {
        await batch.commit();
        toast({
            title: `${selectedClients.length} Client(s) Archived`,
            description: 'The selected clients have been moved to the archive.',
        });
        setClientsData(prev => prev.filter(c => !selectedClients.includes(c.id)));
        setSelectedClients([]);
    } catch (error) {
        toast({
            variant: 'destructive',
            title: 'Error Archiving Clients',
            description: 'There was a problem archiving the selected clients.',
        });
    }
  };


  const confirmDelete = () => {
    if (!firestore || !clientToDelete) return;
    const clientDocRef = doc(firestore, 'clients', clientToDelete.id);
    deleteDocumentNonBlocking(clientDocRef);
    toast({
      title: 'Client Deleted',
      description: `${clientToDelete.firstName} ${clientToDelete.lastName} has been deleted.`,
    });
    setClientsData(prev => prev.filter(c => c.id !== clientToDelete.id));
    setDeleteClientOpen(false);
    setClientToDelete(null);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleExportClick = async () => {
    if (isLoading) {
        toast({
            variant: "default",
            title: "Exporting...",
            description: "Please wait while we gather all the data.",
        });
        return;
    }

    if (!firestore) {
        toast({ variant: "destructive", title: "Export Failed", description: "Database not available." });
        return;
    }

    // Fetch all clients for export
    const allClientsSnapshot = await getDocs(collection(firestore, 'clients'));
    const allClientsData = allClientsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    if (allClientsData.length === 0) {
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

    const headers = [...clientHeaders];
    const csvRows = [headers.join(',')];

    allClientsData.forEach((client: any) => {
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

      const row = headers.map(header => {
          let value = clientRowData[header];
          const stringValue = value === null || value === undefined ? '' : String(value);
          return `"${stringValue.replace(/"/g, '""')}"`;
      });
      csvRows.push(row.join(','));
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
      description: `${allClientsData.length} clients have been exported.`,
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
        const recordsToProcess = lines.slice(1);
        
        const existingStudentNos = new Set(allClientsForDialog?.map(c => c.studentNo).filter(Boolean));
        let successCount = 0;
        let skippedCount = 0;
        let errorCount = 0;

        const { id: toastId } = toast({
            title: "Importing...",
            description: `Processing ${recordsToProcess.length} records. This may take a while.`,
        });
        
        const BATCH_SIZE = 400; // Firestore batch limit is 500, use a safe number
        for (let i = 0; i < recordsToProcess.length; i += BATCH_SIZE) {
          const batchLines = recordsToProcess.slice(i, i + BATCH_SIZE);
          const batch = writeBatch(firestore);

          for (const line of batchLines) {
              const data = line.split(',').map(d => d.trim().replace(/"/g, ''));
              const record: any = {};
              headers.forEach((header, index) => {
                  if (data[index]) record[header] = data[index];
              });

              if (record.studentNo && existingStudentNos.has(record.studentNo)) {
                  skippedCount++;
                  continue; 
              }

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

              const newClientRef = doc(collection(firestore, 'clients'));
              batch.set(newClientRef, clientData);
              if (clientData.studentNo) existingStudentNos.add(clientData.studentNo);
              successCount++;
          }
          
          try {
            await batch.commit();
            toast.update(toastId, {
              title: "Importing...",
              description: `Processed ${Math.min(i + BATCH_SIZE, recordsToProcess.length)} of ${recordsToProcess.length} records.`,
            });
          } catch (e: any) {
            errorCount += batchLines.length;
            console.error("Firestore batch commit failed:", e);
            toast.update(toastId, {
              variant: "destructive",
              title: "Import Failed",
              description: `An error occurred during the bulk import process.`,
            });
            if(event.target) event.target.value = '';
            return;
          }
        }

        toast.update(toastId, {
            title: "Import Complete",
            description: `${successCount} new clients imported. ${skippedCount} duplicates skipped. ${errorCount > 0 ? `${errorCount} failed.` : ''}`,
        });
        
        if(event.target) event.target.value = '';
    };
    reader.readAsText(file);
  };


  return (
    <>
      <Tabs defaultValue="all" onValueChange={(value) => {
        setActiveTab(value);
        setSelectedClients([]);
      }}>
        <div className="flex items-center">
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="archived">
              Archived
            </TabsTrigger>
          </TabsList>
          <div className="ml-auto flex items-center gap-2">
            {selectedClients.length > 0 && activeTab !== 'archived' && (
              <Button size="sm" variant="outline" className="h-8 gap-1" onClick={handleArchiveSelected}>
                <Archive className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                  Archive Selected ({selectedClients.length})
                </span>
              </Button>
            )}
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
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                       <Checkbox
                        checked={
                          paginatedClients.length > 0 &&
                          selectedClients.length === paginatedClients.length
                        }
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedClients(paginatedClients.map(c => c.id));
                          } else {
                            setSelectedClients([]);
                          }
                        }}
                        aria-label="Select all"
                      />
                    </TableHead>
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
                  {isLoading && (
                     Array.from({ length: itemsPerPage }).map((_, index) => (
                        <TableRow key={index}>
                            <TableCell colSpan={6}>
                                <Skeleton className="h-8" />
                            </TableCell>
                        </TableRow>
                     ))
                  )}
                  {!isLoading && paginatedClients.map((client) => (
                    <TableRow key={client.id} data-state={selectedClients.includes(client.id) && "selected"}>
                      <TableCell>
                        <Checkbox
                          checked={selectedClients.includes(client.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedClients([...selectedClients, client.id]);
                            } else {
                              setSelectedClients(selectedClients.filter(id => id !== client.id));
                            }
                          }}
                          aria-label={`Select ${client.firstName} ${client.lastName}`}
                        />
                      </TableCell>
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
                Showing <strong>{paginatedClients.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}</strong> to <strong>{Math.min(currentPage * itemsPerPage, clientsData.length)}</strong> of <strong>{clientsData.length}</strong> items
              </div>
              {totalPages > 1 && (
                  <div className="ml-auto">
                    <Button variant="outline" size="sm" onClick={handlePreviousPage} disabled={currentPage === 1}>Previous</Button>
                    <Button variant="outline" size="sm" className="ml-2" onClick={handleNextPage} disabled={currentPage === totalPages}>Next</Button>
                  </div>
              )}
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>
      <AddClientDialog open={isAddClientOpen} onOpenChange={setAddClientOpen} client={null} allClients={allClientsForDialog}/>
      {editingClient && <AddClientDialog open={isEditClientOpen} onOpenChange={setEditClientOpen} client={editingClient} allClients={allClientsForDialog} />}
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
