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
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import {
  FileDown,
  MoreHorizontal,
  Pencil,
  PlusCircle,
  Trash,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { AddMedicineDialog } from './add-medicine-dialog';
import { AddStockDialog } from './add-stock-dialog';
import { useFirestore, useCollection, useMemoFirebase, deleteDocumentNonBlocking, useUser } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { DeleteMedicineDialog } from './delete-medicine-dialog';
import { Input } from '@/components/ui/input';

export function InventoryTable() {
  const [isAddMedicineOpen, setAddMedicineOpen] = useState(false);
  const [isEditMedicineOpen, setEditMedicineOpen] = useState(false);
  const [isAddStockOpen, setAddStockOpen] = useState(false);
  const [isDeleteMedicineOpen, setDeleteMedicineOpen] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [editingMedicine, setEditingMedicine] = useState(null);
  const [medicineToDelete, setMedicineToDelete] = useState(null);
  const { toast } = useToast();
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');

  const firestore = useFirestore();
  const { user } = useUser();
  const inventoryQuery = useMemoFirebase(
    () => (firestore && user ? collection(firestore, 'inventory') : null),
    [firestore, user]
  );
  const { data: inventoryData, isLoading } = useCollection(inventoryQuery);
  
  const filteredData = useMemo(() => {
    if (!inventoryData) return [];
    return inventoryData.filter(item =>
      item.medicineName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.batchNo && item.batchNo.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [inventoryData, searchTerm]);

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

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

  const handleAddStock = (medicine) => {
    setSelectedMedicine(medicine);
    setAddStockOpen(true);
  }
  
  const handleEditMedicine = (medicine) => {
    setEditingMedicine(medicine);
    setEditMedicineOpen(true);
  };
  
  const handleDeleteMedicine = (medicine) => {
    setMedicineToDelete(medicine);
    setDeleteMedicineOpen(true);
  };

  const confirmDelete = () => {
    if (!firestore || !medicineToDelete) return;
    const medicineDocRef = doc(firestore, 'inventory', medicineToDelete.id);
    deleteDocumentNonBlocking(medicineDocRef);
    toast({
      title: 'Medicine Deleted',
      description: `${medicineToDelete.medicineName} has been removed from the inventory.`,
    });
    setDeleteMedicineOpen(false);
    setMedicineToDelete(null);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Medicine List</CardTitle>
              <CardDescription>
                Detailed list of all medicines in inventory.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" className="h-8 gap-1" onClick={() => {
                  setEditingMedicine(null);
                  setAddMedicineOpen(true);
              }}>
                <PlusCircle className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                  Add New Medicine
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
           <div className="mt-4">
              <Input 
                placeholder="Search by medicine name or batch no..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1); // Reset page on new search
                }}
                className="w-full sm:w-1/3"
              />
           </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medicine Name</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Batch No.</TableHead>
                <TableHead>Expiry Date</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                 Array.from({ length: itemsPerPage }).map((_, index) => (
                    <TableRow key={index}>
                        <TableCell colSpan={6}>
                            <Skeleton className="h-8" />
                        </TableCell>
                    </TableRow>
                 ))
              ) : (
                paginatedData.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.medicineName}</TableCell>
                    <TableCell>{item.stock}</TableCell>
                    <TableCell>{item.type}</TableCell>
                    <TableCell>{item.batchNo}</TableCell>
                    <TableCell>
                      {item.expiryDate ? new Date(item.expiryDate).toLocaleDateString() : 'N/A'}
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
                          <DropdownMenuItem onClick={() => handleAddStock(item)}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add Stock
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleEditMedicine(item)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive hover:bg-destructive hover:text-destructive-foreground focus:bg-destructive focus:text-destructive-foreground" onClick={() => handleDeleteMedicine(item)}>
                            <Trash className="mr-2 h-4 w-4" />
                            Delete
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
            Showing <strong>{paginatedData.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}</strong> to <strong>{Math.min(currentPage * itemsPerPage, filteredData.length)}</strong> of{' '}
            <strong>{filteredData.length}</strong> items
          </div>
           <div className="ml-auto">
                <Button variant="outline" size="sm" onClick={handlePreviousPage} disabled={currentPage === 1}>Previous</Button>
                <Button variant="outline" size="sm" className="ml-2" onClick={handleNextPage} disabled={currentPage === totalPages}>Next</Button>
            </div>
        </CardFooter>
      </Card>
      <AddMedicineDialog open={isAddMedicineOpen} onOpenChange={setAddMedicineOpen} medicine={null} />
      {editingMedicine && <AddMedicineDialog open={isEditMedicineOpen} onOpenChange={setEditMedicineOpen} medicine={editingMedicine} />}
      {selectedMedicine && <AddStockDialog open={isAddStockOpen} onOpenChange={setAddStockOpen} medicine={selectedMedicine} />}
      {medicineToDelete && (
        <DeleteMedicineDialog
          open={isDeleteMedicineOpen}
          onOpenChange={setDeleteMedicineOpen}
          onConfirm={confirmDelete}
          medicineName={medicineToDelete.medicineName}
        />
      )}
    </>
  );
}

    