'use client';
import { useState } from 'react';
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
import { useFirestore, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { DeleteMedicineDialog } from './delete-medicine-dialog';

export function InventoryTable() {
  const [isAddMedicineOpen, setAddMedicineOpen] = useState(false);
  const [isEditMedicineOpen, setEditMedicineOpen] = useState(false);
  const [isAddStockOpen, setAddStockOpen] = useState(false);
  const [isDeleteMedicineOpen, setDeleteMedicineOpen] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [editingMedicine, setEditingMedicine] = useState(null);
  const [medicineToDelete, setMedicineToDelete] = useState(null);
  const { toast } = useToast();

  const firestore = useFirestore();
  const inventoryQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'inventory') : null),
    [firestore]
  );
  const { data: inventoryData, isLoading } = useCollection(inventoryQuery);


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
                 Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                        <TableCell colSpan={6}>
                            <Skeleton className="h-8" />
                        </TableCell>
                    </TableRow>
                 ))
              ) : (
                inventoryData?.map((item) => (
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
                          <Button
                            variant="ghost"
                            className="w-full justify-start text-sm px-2"
                             onClick={() => handleAddStock(item)}
                          >
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add Stock
                          </Button>
                          <Button
                            variant="ghost"
                            className="w-full justify-start text-sm px-2"
                            onClick={() => handleEditMedicine(item)}
                          >
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            className="w-full justify-start text-sm px-2 text-red-600 hover:text-red-700"
                            onClick={() => handleDeleteMedicine(item)}
                          >
                            <Trash className="mr-2 h-4 w-4" />
                            Delete
                          </Button>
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
            Showing <strong>1–{inventoryData?.length || 0}</strong> of{' '}
            <strong>{inventoryData?.length || 0}</strong> items
          </div>
           <div className="ml-auto">
                <Button variant="outline" size="sm">Previous</Button>
                <Button variant="outline" size="sm" className="ml-2">Next</Button>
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
