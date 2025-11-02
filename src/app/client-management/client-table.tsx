'use client';
import { useState, useMemo, useRef } from 'react';
import {
  collection,
  serverTimestamp,
  doc,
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

  const clientsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'clients');
  }, [firestore]);

  const { data: clientsData, isLoading } = useCollection(clientsQuery);
  
  const filteredClients = useMemo(() => {
    if (!clientsData) return [];
    let clients = clientsData;
    if (activeTab === 'active') {
        clients = clients.filter(client => client.status === 'active' || !client.status);
    } else if (activeTab === 'archived') {
        clients = clients.filter(client => client.status === 'archived');
    }

    return clients.filter(client =>
        ((client.firstName && client.firstName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (client.lastName && client.lastName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (client.studentNo && client.studentNo.toLowerCase().includes(searchTerm.toLowerCase())))
    );
  }, [clientsData, searchTerm, activeTab]);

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
    if (!clientsData || clientsData.length === 0) {
      toast({
        variant: "destructive",
        title: "Export Failed",
        description: "No client data to export.",
      });
      return;
    }

    const headers = [
      "id", "lastName", "firstName", "middleName", "category", "studentNo", 
      "academics.gradeLevel", "academics.strand", "academics.section", "academics.schoolLevel", "academics.course",
      "parents.guardianName", "birthday", "age", "height", "weight", "contactNumber", 
      "parents.fatherName", "parents.fatherContact", "parents.motherName", "parents.motherContact", "parents.guardianContact",
      "lastVisit",
    ];
    
    const csvRows = [headers.join(',')];

    clientsData.forEach((client, index) => {
      const row = headers.map(header => {
        let value;
        if (header === 'id') {
            value = index + 1;
        } else if (header.includes('.')) {
          const [parent, child] = header.split('.');
          value = client[parent] ? client[parent][child] : '';
        } else {
          value = client[header];
        }
        // Handle null/undefined and wrap in quotes if it contains a comma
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
    link.setAttribute('download', 'clients.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: "Export Successful",
      description: `${clientsData.length} records have been exported.`,
    });
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      const text = e.target?.result;
      if (typeof text !== 'string') return;
      
      const lines = text.split(/\r\n|\n/);
      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      const clients = [];

      for (let i = 1; i < lines.length; i++) {
        if (!lines[i]) continue;
        const data = lines[i].split(',').map(d => d.trim().replace(/"/g, ''));
        const client: any = {};
        headers.forEach((header, index) => {
          if (header === 'id') return; // Skip the ID column from CSV
          // A simple way to handle nested objects based on dot notation in headers
          if(header.includes('.')) {
              const [parent, child] = header.split('.');
              if(!client[parent]) client[parent] = {};
              client[parent][child] = data[index] || null;
          } else {
              client[header] = data[index] || null;
          }
        });
        clients.push(client);
      }

      if (!firestore) {
        toast({
            variant: "destructive",
            title: "Import Failed",
            description: "Firestore is not available.",
        });
        return;
      }
      
      const clientsCollection = collection(firestore, 'clients');
      const now = serverTimestamp();
      let successCount = 0;
      let errorCount = 0;

      toast({
          title: "Importing...",
          description: `Processing ${clients.length} records.`,
      });
      
      for(const client of clients) {
        try {
            const clientData = {
                ...client,
                createdAt: now,
                updatedAt: now,
            };
            addDocumentNonBlocking(clientsCollection, clientData);
            successCount++;
        } catch(e) {
            console.error("Failed to import client:", e);
            errorCount++;
        }
      }

      toast({
          title: "Import Complete",
          description: `${successCount} records imported successfully. ${errorCount} failed.`,
      });

    };
    reader.readAsText(file);
    // Reset file input
    if(event.target) event.target.value = '';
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
                <DropdownMenuLabel>Filter by</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem checked>
                  Category
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem>School Level</DropdownMenuCheckboxItem>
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
        <TabsContent value="all">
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
                  {isLoading && (
                     Array.from({ length: itemsPerPage }).map((_, index) => (
                        <TableRow key={index}>
                            <TableCell colSpan={5}>
                                <Skeleton className="h-8" />
                            </TableCell>
                        </TableRow>
                     ))
                  )}
                  {paginatedClients.map((client) => (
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
         <TabsContent value="active">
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
                  {isLoading && (
                     Array.from({ length: itemsPerPage }).map((_, index) => (
                        <TableRow key={index}>
                            <TableCell colSpan={5}>
                                <Skeleton className="h-8" />
                            </TableCell>
                        </TableRow>
                     ))
                  )}
                  {paginatedClients.map((client) => (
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
         <TabsContent value="archived">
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
                  {isLoading && (
                     Array.from({ length: itemsPerPage }).map((_, index) => (
                        <TableRow key={index}>
                            <TableCell colSpan={5}>
                                <Skeleton className="h-8" />
                            </TableCell>
                        </TableRow>
                     ))
                  )}
                  {paginatedClients.map((client) => (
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
      <AddClientDialog open={isAddClientOpen} onOpenChange={setAddClientOpen} client={null}/>
      {editingClient && <AddClientDialog open={isEditClientOpen} onOpenChange={setEditClientOpen} client={editingClient} />}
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

    