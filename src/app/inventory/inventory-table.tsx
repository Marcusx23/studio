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
import { useFirestore, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { DeleteMedicineDialog } from './delete-medicine-dialog';
import { Input } from '@/components/ui/input';

const medicineMockData = [
  { id: "1", medicineName: "Paracetamol", stock: 150, type: "Tablet", batchNo: "P001", expiryDate: "2025-12-31" },
  { id: "2", medicineName: "Ibuprofen", stock: 8, type: "Tablet", batchNo: "I002", expiryDate: "2026-05-30" },
  { id: "3", medicineName: "Amoxicillin", stock: 75, type: "Capsule", batchNo: "A003", expiryDate: "2025-11-20" },
  { id: "4", medicineName: "Loratadine", stock: 50, type: "Tablet", batchNo: "L004", expiryDate: "2025-11-15" },
  { id: "5", medicineName: "Salbutamol", stock: 30, type: "Inhaler", batchNo: "S005", expiryDate: "2026-01-10" },
  { id: "6", medicineName: "Antacid", stock: 120, type: "Liquid", batchNo: "AN006", expiryDate: "2025-08-01" },
  { id: "7", medicineName: "Cetirizine", stock: 90, type: "Tablet", batchNo: "C007", expiryDate: "2026-03-22" },
  { id: "8", medicineName: "Mefenamic Acid", stock: 45, type: "Capsule", batchNo: "M008", expiryDate: "2025-10-05" },
  { id: "9", medicineName: "Guaifenesin", stock: 60, type: "Syrup", batchNo: "G009", expiryDate: "2026-04-12" },
  { id: "10", medicineName: "Dextromethorphan", stock: 40, type: "Syrup", batchNo: "D010", expiryDate: "2025-09-18" },
  { id: "11", medicineName: "Aspirin", stock: 200, type: "Tablet", batchNo: "AS011", expiryDate: "2027-01-01" },
  { id: "12", medicineName: "Naproxen", stock: 65, type: "Tablet", batchNo: "N012", expiryDate: "2026-07-19" },
  { id: "13", medicineName: "Omeprazole", stock: 35, type: "Capsule", batchNo: "O013", expiryDate: "2025-06-25" },
  { id: "14", medicineName: "Ranitidine", stock: 0, type: "Tablet", batchNo: "R014", expiryDate: "2024-12-01" },
  { id: "15", medicineName: "Loperamide", stock: 80, type: "Tablet", batchNo: "LP015", expiryDate: "2026-08-30" },
  { id: "16", medicineName: "Simethicone", stock: 110, type: "Tablet", batchNo: "SM016", expiryDate: "2025-07-22" },
  { id: "17", medicineName: "Hydrocortisone Cream", stock: 25, type: "Ointment", batchNo: "HC017", expiryDate: "2026-02-14" },
  { id: "18", medicineName: "Clotrimazole Cream", stock: 22, type: "Ointment", batchNo: "CC018", expiryDate: "2025-05-10" },
  { id: "19", medicineName: "Bacitracin Ointment", stock: 38, type: "Ointment", batchNo: "BO019", expiryDate: "2026-09-01" },
  { id: "20", medicineName: "Betadine", stock: 150, type: "Liquid", batchNo: "BT020", expiryDate: "2027-03-15" },
  { id: "21", medicineName: "Gaviscon", stock: 95, type: "Liquid", batchNo: "GV021", expiryDate: "2025-11-11" },
  { id: "22", medicineName: "Kremil-S", stock: 130, type: "Tablet", batchNo: "KS022", expiryDate: "2026-10-10" },
  { id: "23", medicineName: "Biogesic", stock: 300, type: "Tablet", batchNo: "BG023", expiryDate: "2027-02-28" },
  { id: "24", medicineName: "Neozep", stock: 180, type: "Tablet", batchNo: "NZ024", expiryDate: "2026-06-06" },
  { id: "25", medicineName: "Bioflu", stock: 170, type: "Tablet", batchNo: "BF025", expiryDate: "2026-07-07" },
  { id: "26", medicineName: "Solmux", stock: 85, type: "Capsule", batchNo: "SL026", expiryDate: "2025-04-04" },
  { id: "27", medicineName: "Robitussin", stock: 55, type: "Syrup", batchNo: "RB027", expiryDate: "2025-03-03" },
  { id: "28", medicineName: "Advil", stock: 95, type: "Tablet", batchNo: "AD028", expiryDate: "2026-08-08" },
  { id: "29", medicineName: "Medicol", stock: 115, type: "Capsule", batchNo: "MD029", expiryDate: "2026-09-09" },
  { id: "30", medicineName: "Alaxan", stock: 145, type: "Tablet", batchNo: "AL030", expiryDate: "2026-11-11" },
  { id: "31", medicineName: "Ascorbic Acid", stock: 500, type: "Tablet", batchNo: "AA031", expiryDate: "2027-04-01" },
  { id: "32", medicineName: "Vitamin B-Complex", stock: 350, type: "Tablet", batchNo: "VB032", expiryDate: "2027-05-02" },
  { id: "33", medicineName: "Ferrous Sulfate", stock: 250, type: "Tablet", batchNo: "FS033", expiryDate: "2026-12-12" },
  { id: "34", medicineName: "Calcium Carbonate", stock: 400, type: "Tablet", batchNo: "CC034", expiryDate: "2027-06-06" },
  { id: "35", medicineName: "Multivitamins", stock: 600, type: "Tablet", batchNo: "MV035", expiryDate: "2027-07-07" },
  { id: "36", medicineName: "Co-amoxiclav", stock: 60, type: "Tablet", batchNo: "CA036", expiryDate: "2025-02-02" },
  { id: "37", medicineName: "Ciprofloxacin", stock: 40, type: "Tablet", batchNo: "CP037", expiryDate: "2025-08-18" },
  { id: "38", medicineName: "Azithromycin", stock: 30, type: "Tablet", batchNo: "AZ038", expiryDate: "2025-09-20" },
  { id: "39", medicineName: "Metronidazole", stock: 50, type: "Tablet", batchNo: "MT039", expiryDate: "2026-01-15" },
  { id: "40", medicineName: "Doxycycline", stock: 20, type: "Capsule", batchNo: "DX040", expiryDate: "2025-07-30" },
  { id: "41", medicineName: "Clindamycin", stock: 25, type: "Capsule", batchNo: "CL041", expiryDate: "2025-10-25" },
  { id: "42", medicineName: "Erythromycin", stock: 55, type: "Tablet", batchNo: "ER042", expiryDate: "2026-04-22" },
  { id: "43", medicineName: "Metformin", stock: 150, type: "Tablet", batchNo: "MF043", expiryDate: "2026-11-30" },
  { id: "44", medicineName: "Gliclazide", stock: 80, type: "Tablet", batchNo: "GC044", expiryDate: "2026-05-15" },
  { id: "45", medicineName: "Losartan", stock: 180, type: "Tablet", batchNo: "LS045", expiryDate: "2027-02-10" },
  { id: "46", medicineName: "Amlodipine", stock: 220, type: "Tablet", batchNo: "AM046", expiryDate: "2027-03-20" },
  { id: "47", medicineName: "Metoprolol", stock: 120, type: "Tablet", batchNo: "MP047", expiryDate: "2026-10-18" },
  { id: "48", medicineName: "Simvastatin", stock: 100, type: "Tablet", batchNo: "SV048", expiryDate: "2026-08-25" },
  { id: "49", medicineName: "Atorvastatin", stock: 90, type: "Tablet", batchNo: "AT049", expiryDate: "2026-09-28" },
  { id: "50", medicineName: "Warfarin", stock: 15, type: "Tablet", batchNo: "WF050", expiryDate: "2025-01-20" },
  { id: "51", medicineName: "Clopidogrel", stock: 35, type: "Tablet", batchNo: "CG051", expiryDate: "2025-12-22" },
  { id: "52", medicineName: "Furosemide", stock: 70, type: "Tablet", batchNo: "FR052", expiryDate: "2026-02-18" },
  { id: "53", medicineName: "Hydrochlorothiazide", stock: 85, type: "Tablet", batchNo: "HC053", expiryDate: "2026-03-25" },
  { id: "54", medicineName: "Spironolactone", stock: 45, type: "Tablet", batchNo: "SP054", expiryDate: "2025-11-05" },
  { id: "55", medicineName: "Prednisone", stock: 60, type: "Tablet", batchNo: "PR055", expiryDate: "2026-04-10" },
  { id: "56", medicineName: "Dexamethasone", stock: 40, type: "Tablet", batchNo: "DM056", expiryDate: "2026-05-20" },
  { id: "57", medicineName: "Montelukast", stock: 70, type: "Tablet", batchNo: "ML057", expiryDate: "2026-07-14" },
  { id: "58", medicineName: "Fluticasone", stock: 20, type: "Nasal Spray", batchNo: "FL058", expiryDate: "2025-08-19" },
  { id: "59", medicineName: "Budesonide", stock: 18, type: "Inhaler", batchNo: "BD059", expiryDate: "2025-09-21" },
  { id: "60", medicineName: "Tiotropium", stock: 12, type: "Inhaler", batchNo: "TI060", expiryDate: "2025-10-29" },
  { id: "61", medicineName: "Insulin Glargine", stock: 10, type: "Vial", batchNo: "IG061", expiryDate: "2025-01-15" },
  { id: "62", medicineName: "Insulin Lispro", stock: 8, type: "Vial", batchNo: "IL062", expiryDate: "2025-02-20" },
  { id: "63", medicineName: "Levothyroxine", stock: 90, type: "Tablet", batchNo: "LT063", expiryDate: "2027-01-05" },
  { id: "64", medicineName: "Gabapentin", stock: 60, type: "Capsule", batchNo: "GB064", expiryDate: "2026-06-16" },
  { id: "65", medicineName: "Pregabalin", stock: 50, type: "Capsule", batchNo: "PG065", expiryDate: "2026-07-26" },
  { id: "66", medicineName: "Sertraline", stock: 80, type: "Tablet", batchNo: "ST066", expiryDate: "2026-09-11" },
  { id: "67", medicineName: "Escitalopram", stock: 70, type: "Tablet", batchNo: "ES067", expiryDate: "2026-10-13" },
  { id: "68", medicineName: "Fluoxetine", stock: 65, type: "Capsule", batchNo: "FX068", expiryDate: "2026-11-14" },
  { id: "69", medicineName: "Alprazolam", stock: 40, type: "Tablet", batchNo: "AP069", expiryDate: "2025-04-24" },
  { id: "70", medicineName: "Diazepam", stock: 30, type: "Tablet", batchNo: "DZ070", expiryDate: "2025-05-26" },
  { id: "71", medicineName: "Zolpidem", stock: 20, type: "Tablet", batchNo: "ZP071", expiryDate: "2025-06-27" },
  { id: "72", medicineName: "Tramadol", stock: 100, type: "Capsule", batchNo: "TR072", expiryDate: "2026-01-01" },
  { id: "73", medicineName: "Codeine", stock: 50, type: "Tablet", batchNo: "CD073", expiryDate: "2025-02-02" },
  { id: "74", medicineName: "Morphine", stock: 10, type: "Ampule", batchNo: "MR074", expiryDate: "2025-03-03" },
  { id: "75", medicineName: "Ondansetron", stock: 25, type: "Tablet", batchNo: "ON075", expiryDate: "2025-12-01" },
  { id: "76", medicineName: "Domperidone", stock: 45, type: "Tablet", batchNo: "DP076", expiryDate: "2026-02-01" },
  { id: "77", medicineName: "Hyoscine", stock: 65, type: "Tablet", batchNo: "HY077", expiryDate: "2026-03-01" },
  { id: "78", medicineName: "Allopurinol", stock: 55, type: "Tablet", batchNo: "AL078", expiryDate: "2026-08-01" },
  { id: "79", medicineName: "Colchicine", stock: 35, type: "Tablet", batchNo: "CH079", expiryDate: "2025-11-01" },
  { id: "80", medicineName: "Folic Acid", stock: 300, type: "Tablet", batchNo: "FA080", expiryDate: "2027-08-01" },
  { id: "81", medicineName: "Potassium Chloride", stock: 100, type: "Tablet", batchNo: "PC081", expiryDate: "2026-09-01" },
  { id: "82", medicineName: "Magnesium Oxide", stock: 120, type: "Tablet", batchNo: "MO082", expiryDate: "2026-10-01" },
  { id: "83", medicineName: "Zinc Sulfate", stock: 150, type: "Tablet", batchNo: "ZS083", expiryDate: "2027-04-05" },
  { id: "84", medicineName: "Oral Rehydration Salts", stock: 200, type: "Sachet", batchNo: "OR084", expiryDate: "2026-05-05" },
  { id: "85", medicineName: "Phenylephrine", stock: 90, type: "Tablet", batchNo: "PH085", expiryDate: "2025-09-05" },
  { id: "86", medicineName: "Carbocisteine", stock: 80, type: "Capsule", batchNo: "CB086", expiryDate: "2026-02-22" },
  { id: "87", medicineName: "Ambroxol", stock: 70, type: "Syrup", batchNo: "AX087", expiryDate: "2025-10-10" },
  { id: "88", medicineName: "Lagundi", stock: 110, type: "Tablet", batchNo: "LG088", expiryDate: "2026-11-11" },
  { id: "89", medicineName: "Sambong", stock: 100, type: "Tablet", batchNo: "SB089", expiryDate: "2026-12-12" },
  { id: "90", medicineName: "Senna", stock: 60, type: "Tablet", batchNo: "SN090", expiryDate: "2025-07-17" },
  { id: "91", medicineName: "Bisacodyl", stock: 50, type: "Tablet", batchNo: "BS091", expiryDate: "2025-08-18" },
  { id: "92", medicineName: "Lactulose", stock: 40, type: "Syrup", batchNo: "LC092", expiryDate: "2025-09-19" },
  { id: "93", medicineName: "Calamine Lotion", stock: 30, type: "Lotion", batchNo: "CL093", expiryDate: "2026-03-23" },
  { id: "94", medicineName: "Silver Sulfadiazine", stock: 15, type: "Cream", batchNo: "SS094", expiryDate: "2025-04-24" },
  { id: "95", medicineName: "Mupirocin", stock: 18, type: "Ointment", batchNo: "MP095", expiryDate: "2025-05-25" },
  { id: "96", medicineName: "Ketoconazole", stock: 22, type: "Cream", batchNo: "KT096", expiryDate: "2025-06-26" },
  { id: "97", medicineName: "Terbinafine", stock: 19, type: "Cream", batchNo: "TB097", expiryDate: "2025-07-27" },
  { id: "98", medicineName: "Acyclovir", stock: 28, type: "Cream", batchNo: "AC098", expiryDate: "2025-08-28" },
  { id: "99", medicineName: "Permethrin", stock: 12, type: "Lotion", batchNo: "PM099", expiryDate: "2025-09-29" },
  { id: "100", medicineName: "Ivermectin", stock: 5, type: "Tablet", batchNo: "IV100", expiryDate: "2025-10-30" },
  { id: "101", medicineName: "Mebendazole", stock: 80, type: "Tablet", batchNo: "MB101", expiryDate: "2026-01-31" }
];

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
  const inventoryQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'inventory') : null),
    [firestore]
  );
  // We are using mock data for now.
  // const { data: inventoryData, isLoading } = useCollection(inventoryQuery);
  const inventoryData = medicineMockData;
  const isLoading = false;
  
  const filteredData = useMemo(() => {
    if (!inventoryData) return [];
    return inventoryData.filter(item =>
      item.medicineName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.batchNo.toLowerCase().includes(searchTerm.toLowerCase())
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
                          <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteMedicine(item)}>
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
            Showing <strong>{(currentPage - 1) * itemsPerPage + 1}</strong> to <strong>{Math.min(currentPage * itemsPerPage, filteredData.length)}</strong> of{' '}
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
