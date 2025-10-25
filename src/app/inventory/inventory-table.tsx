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

const inventoryData = [
  {
    id: '1',
    medicineName: 'Paracetamol',
    stock: 95,
    type: 'Tablet',
    batchNo: 'P001',
    expiryDate: '2026-12-31',
  },
  {
    id: '2',
    medicineName: 'Ibuprofen',
    stock: 8,
    type: 'Tablet',
    batchNo: 'I002',
    expiryDate: '2025-11-30',
  },
  {
    id: '3',
    medicineName: 'Antacid',
    stock: 120,
    type: 'Liquid',
    batchNo: 'A003',
    expiryDate: '2026-06-30',
  },
  {
    id: '4',
    medicineName: 'Loratadine',
    stock: 50,
    type: 'Tablet',
    batchNo: 'L004',
    expiryDate: '2025-11-15',
  },
];

export function InventoryTable() {
  const [isAddMedicineOpen, setAddMedicineOpen] = useState(false);
  const [isAddStockOpen, setAddStockOpen] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState(null);

  const handleAddStock = (medicine) => {
    setSelectedMedicine(medicine);
    setAddStockOpen(true);
  }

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
              <Button size="sm" className="h-8 gap-1" onClick={() => setAddMedicineOpen(true)}>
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
              {inventoryData.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.medicineName}</TableCell>
                  <TableCell>{item.stock}</TableCell>
                  <TableCell>{item.type}</TableCell>
                  <TableCell>{item.batchNo}</TableCell>
                  <TableCell>
                    {new Date(item.expiryDate).toLocaleDateString()}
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
                        >
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          className="w-full justify-start text-sm px-2 text-red-600 hover:text-red-700"
                        >
                          <Trash className="mr-2 h-4 w-4" />
                          Delete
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
            Showing <strong>1–{inventoryData.length}</strong> of{' '}
            <strong>{inventoryData.length}</strong> items
          </div>
           <div className="ml-auto">
                <Button variant="outline" size="sm">Previous</Button>
                <Button variant="outline" size="sm" className="ml-2">Next</Button>
            </div>
        </CardFooter>
      </Card>
      <AddMedicineDialog open={isAddMedicineOpen} onOpenChange={setAddMedicineOpen} />
      <AddStockDialog open={isAddStockOpen} onOpenChange={setAddStockOpen} medicine={selectedMedicine} />
    </>
  );
}
