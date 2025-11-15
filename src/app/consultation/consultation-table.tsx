'use client';
import { useState, useMemo, useRef, useEffect } from 'react';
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
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import {
  File,
  FileDown,
  MoreHorizontal,
  Pencil,
  PlusCircle,
  Eye,
  Search,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useFirestore, useCollection, useMemoFirebase, addDocumentNonBlocking, useUserProfile, useUser } from '@/firebase';
import { collection, query, orderBy, where, serverTimestamp, getDocs } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { ViewConsultationDialog } from './view-consultation-dialog';
import { NewConsultationDialog } from './new-consultation-dialog';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

export default function ConsultationTable({ onNewConsultation }) {
    const firestore = useFirestore();
    const { user } = useUser();
    const { toast } = useToast();
    const { userProfile } = useUserProfile();
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    const [isViewOpen, setViewOpen] = useState(false);
    const [selectedConsultation, setSelectedConsultation] = useState(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [editingConsultation, setEditingConsultation] = useState(null);
    const [isEditOpen, setEditOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [allConsultations, setAllConsultations] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);


    useEffect(() => {
        if(!firestore) return;
        setIsLoading(true);
        const q = query(collection(firestore, 'consultations'), orderBy('dateTime', 'desc'));

        getDocs(q).then(snapshot => {
            const consultations = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setAllConsultations(consultations);
            setIsLoading(false);
        }).catch(err => {
            console.error("Error fetching consultations:", err);
            setIsLoading(false);
        });

    }, [firestore]);

    const uniqueConsultations = useMemo(() => {
        if (!allConsultations) return [];
        const unique = new Map();
        allConsultations.forEach(consultation => {
            if (!unique.has(consultation.clientId)) {
                unique.set(consultation.clientId, consultation);
            }
        });
        return Array.from(unique.values());
    }, [allConsultations]);
    
    const filteredConsultations = useMemo(() => {
        if (!uniqueConsultations) return [];
        if (!searchTerm) return uniqueConsultations;
        
        return uniqueConsultations.filter(consultation =>
            consultation.clientName?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [uniqueConsultations, searchTerm]);
    
    const consultationCounts = useMemo(() => {
        if (!allConsultations) return {};
        const counts: { [key: string]: number } = {};
        allConsultations.forEach(consultation => {
            if (consultation.clientId) {
                counts[consultation.clientId] = (counts[consultation.clientId] || 0) + 1;
            }
        });
        return counts;
    }, [allConsultations]);

    const paginatedData = useMemo(() => {
        if (!filteredConsultations) return [];
        const startIndex = (currentPage - 1) * itemsPerPage;
        return filteredConsultations.slice(startIndex, startIndex + itemsPerPage);
    }, [filteredConsultations, currentPage, itemsPerPage]);

    const totalPages = useMemo(() => {
        if (!filteredConsultations) return 1;
        return Math.ceil(filteredConsultations.length / itemsPerPage);
    }, [filteredConsultations, itemsPerPage]);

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

    const handleViewConsultation = (consultation) => {
        setSelectedConsultation(consultation);
        setViewOpen(true);
    };

    const handleEditConsultation = (consultation) => {
        setEditingConsultation(consultation);
        setEditOpen(true);
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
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
        const consultations = [];

        for (let i = 1; i < lines.length; i++) {
            if (!lines[i]) continue;
            const data = lines[i].split(',').map(d => d.trim().replace(/"/g, ''));
            const consultation: any = {};
            headers.forEach((header, index) => {
                const value = data[index] || null;
                switch (header) {
                    case 'clientName':
                        consultation.clientName = value;
                        break;
                    case 'dateTime':
                        consultation.dateTime = value ? new Date(value) : null;
                        break;
                    case 'diagnosis':
                        consultation.diagnosis = value;
                        break;
                    case 'symptoms':
                        consultation.symptoms = value ? value.split(';').map(s => s.trim()) : [];
                        break;
                    case 'medicineGiven.name':
                        if (!consultation.medicineGiven) consultation.medicineGiven = {};
                        consultation.medicineGiven.name = value;
                        break;
                    case 'medicineGiven.quantity':
                        if (!consultation.medicineGiven) consultation.medicineGiven = {};
                        consultation.medicineGiven.quantity = value ? parseInt(value) : null;
                        break;
                    case 'referredToHospital':
                        consultation.referredToHospital = value?.toLowerCase() === 'yes';
                        break;
                    case 'remarks':
                        consultation.remarks = value;
                        break;
                    case 'createdBy':
                        consultation.createdBy = value;
                        break;
                    case 'status': // Explicitly handle the status field
                        consultation.status = value;
                        break;
                    default:
                        // Allows for flexible field mapping based on header name
                        if(header.includes('.')) {
                            const [parent, child] = header.split('.');
                            if(!consultation[parent]) consultation[parent] = {};
                            consultation[parent][child] = value;
                        } else {
                            consultation[header] = value;
                        }
                        break;
                }
            });
            consultations.push(consultation);
        }

        if (!firestore) {
            toast({
                variant: "destructive",
                title: "Import Failed",
                description: "Firestore is not available.",
            });
            return;
        }
        
        const consultationsCollection = collection(firestore, 'consultations');
        let successCount = 0;
        let errorCount = 0;

        toast({
            title: "Importing...",
            description: `Processing ${consultations.length} records.`,
        });
        
        for(const consultation of consultations) {
            try {
                const consultationData = {
                    ...consultation,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                };
                addDocumentNonBlocking(consultationsCollection, consultationData);
                successCount++;
            } catch(e) {
                console.error("Failed to import consultation:", e);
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

    const handleExportClick = () => {
      if (!allConsultations || allConsultations.length === 0) {
        toast({
          variant: "destructive",
          title: "Export Failed",
          description: "No consultation data to export.",
        });
        return;
      }
  
      const headers = [
        "Client Name", "Consultation Date", "Diagnosis", 
        "Symptoms", "Medicine Given", "Quantity", "Referred to Hospital",
        "Remarks", "Created By"
      ];
      
      const csvRows = [headers.join(',')];
  
      allConsultations.forEach(consultation => {
        const row = [
          `"${consultation.clientName || ''}"`,
          `"${consultation.dateTime ? new Date(consultation.dateTime.seconds * 1000).toLocaleString() : ''}"`,
          `"${consultation.diagnosis || ''}"`,
          `"${(consultation.symptoms || []).join('; ')}"`,
          `"${consultation.medicineGiven?.name || 'N/A'}"`,
          `"${consultation.medicineGiven?.quantity || 'N/A'}"`,
          `"${consultation.referredToHospital ? 'Yes' : 'No'}"`,
          `"${(consultation.remarks || '').replace(/"/g, '""')}"`,
          `"${consultation.createdBy || ''}"`
        ];
        csvRows.push(row.join(','));
      });
  
      const csvString = csvRows.join('\n');
      const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', 'consultations.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  
      toast({
        title: "Export Successful",
        description: `${allConsultations.length} records have been exported.`,
      });
    };

  return (
    <>
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>Consultation Reports</CardTitle>
                <CardDescription>
                    A log of all recorded health consultations.
                </CardDescription>
            </div>
            <div className="flex items-center gap-2">
                 <Button size="sm" className="h-8 gap-1" onClick={onNewConsultation}>
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                        New Consultation
                    </span>
                </Button>
                <Button size="sm" variant="outline" className="h-8 gap-1" onClick={handleImportClick}>
                    <File className="h-3.5 w-3.5" />
                    <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                        Import CSV
                    </span>
                </Button>
                 <input 
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept=".csv"
                />
                <Button size="sm" variant="outline" className="h-8 gap-1" onClick={handleExportClick}>
                    <FileDown className="h-3.5 w-3.5" />
                    <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                        Export to CSV
                    </span>
                </Button>
            </div>
        </div>
         <div className="relative mt-4">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
                type="search"
                placeholder="Search by client name..."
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
              <TableHead>Last Consultation</TableHead>
              <TableHead>Last Diagnosis</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
                 Array.from({ length: itemsPerPage }).map((_, index) => (
                    <TableRow key={index}>
                        <TableCell colSpan={5}>
                            <Skeleton className="h-8" />
                        </TableCell>
                    </TableRow>
                 ))
            ) : (
                paginatedData.map((consultation) => (
                <TableRow key={consultation.id}>
                    <TableCell className="font-medium">{consultation.clientName}</TableCell>
                    <TableCell>
                    {consultation.dateTime ? new Date(consultation.dateTime.seconds * 1000).toLocaleDateString() : 'N/A'}
                    </TableCell>
                    <TableCell>{consultation.diagnosis}</TableCell>
                    <TableCell>
                        <Badge variant={consultation.status === 'draft' ? 'secondary' : 'default'}>
                            {consultation.status}
                        </Badge>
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
                        <DropdownMenuItem onClick={() => handleViewConsultation(consultation)}>
                            <Eye className="mr-2 h-4 w-4" />
                            View
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleEditConsultation(consultation)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                        </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                </TableRow>
                ))
            )}
          </TableBody>
        </Table>
      </CardContent>
      <CardFooter>
        <div className="text-xs text-muted-foreground">
          Showing <strong>{paginatedData.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}</strong> to <strong>{Math.min(currentPage * itemsPerPage, filteredConsultations?.length || 0)}</strong> of{' '}
          <strong>{filteredConsultations?.length || 0}</strong> unique clients
        </div>
        <div className="ml-auto">
          <Button variant="outline" size="sm" onClick={handlePreviousPage} disabled={currentPage === 1}>Previous</Button>
          <Button variant="outline" size="sm" className="ml-2" onClick={handleNextPage} disabled={currentPage === totalPages}>Next</Button>
        </div>
      </CardFooter>
    </Card>
    {selectedConsultation && (
        <ViewConsultationDialog 
            open={isViewOpen} 
            onOpenChange={setViewOpen} 
            consultation={selectedConsultation}
            totalConsultations={consultationCounts[selectedConsultation.clientId] || 0}
            allConsultations={allConsultations || []}
            currentUserProfile={userProfile}
        />
    )}
    {isEditOpen && (
        <NewConsultationDialog
            open={isEditOpen}
            onOpenChange={setEditOpen}
            consultation={editingConsultation}
        />
    )}
    </>
  );
}
