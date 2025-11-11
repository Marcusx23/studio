'use client';
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFirestore, addDocumentNonBlocking, setDocumentNonBlocking, useUserProfile } from '@/firebase';
import { collection, doc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';


export function AddMedicineDialog({ open, onOpenChange, medicine }) {
    const firestore = useFirestore();
    const { toast } = useToast();
    const { userProfile } = useUserProfile();
    const [medicineName, setMedicineName] = useState('');
    const [stock, setStock] = useState('');
    const [type, setType] = useState('');
    const [batchNo, setBatchNo] = useState('');
    const [expiryDate, setExpiryDate] = useState('');
    
    const isEditMode = !!medicine;

    useEffect(() => {
      if (isEditMode && medicine) {
        setMedicineName(medicine.medicineName || '');
        setStock(medicine.stock?.toString() || '');
        setType(medicine.type || '');
        setBatchNo(medicine.batchNo || '');
        setExpiryDate(medicine.expiryDate || '');
      } else {
        resetForm();
      }
    }, [medicine, isEditMode, open]);

    const resetForm = () => {
        setMedicineName('');
        setStock('');
        setType('');
        setBatchNo('');
        setExpiryDate('');
    };

    const handleSave = async () => {
        if (!firestore || !medicineName || !stock || !expiryDate) {
            toast({
                variant: 'destructive',
                title: 'Missing Information',
                description: 'Please fill out all required fields.',
            });
            return;
        }

        const medicineData = {
            medicineName,
            stock: parseInt(stock, 10),
            type,
            batchNo,
            expiryDate,
            updatedAt: serverTimestamp(),
        };

        if (isEditMode && medicine.id) {
            const medicineDocRef = doc(firestore, 'inventory', medicine.id);
            setDocumentNonBlocking(medicineDocRef, medicineData, { merge: true });
            toast({
                title: 'Medicine Updated',
                description: `${medicineName} has been updated.`,
            });
        } else {
             const inventoryCollection = collection(firestore, 'inventory');
             const newMedDocRef = await addDocumentNonBlocking(inventoryCollection, {
                ...medicineData,
                createdAt: serverTimestamp(),
            });

            if (newMedDocRef) {
                addDocumentNonBlocking(collection(firestore, 'stock_history'), {
                    medicineId: newMedDocRef.id,
                    medicineName: medicineData.medicineName,
                    quantityChange: `+${medicineData.stock}`,
                    newTotalStock: medicineData.stock,
                    user: userProfile?.name || "Admin User",
                    date: serverTimestamp(),
                    type: 'stock-in'
                });
            }

            toast({
                title: 'Medicine Added',
                description: `${medicineName} has been added to the inventory.`,
            });
        }

        if (!isEditMode) {
            resetForm();
        }
        onOpenChange(false);
    };


  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
        if (!isOpen && !isEditMode) resetForm();
        onOpenChange(isOpen);
    }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit Medicine' : 'Add New Medicine'}</DialogTitle>
          <DialogDescription>
            {isEditMode ? `Editing details for ${medicine.medicineName}.` : 'Fill in the details below to add a new medicine to the inventory.'}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="medicineName" className="text-right">
              Medicine Name
            </Label>
            <Input id="medicineName" placeholder="e.g., Paracetamol" className="col-span-3" value={medicineName} onChange={(e) => setMedicineName(e.target.value)} />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="stock" className="text-right">
              Stock
            </Label>
            <Input id="stock" type="number" placeholder="e.g., 100" className="col-span-3" value={stock} onChange={(e) => setStock(e.target.value)}/>
          </div>
           <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="type" className="text-right">
              Type
            </Label>
            <Select onValueChange={setType} value={type}>
                <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="tablet">Tablet</SelectItem>
                    <SelectItem value="capsule">Capsule</SelectItem>
                    <SelectItem value="liquid">Liquid</SelectItem>
                    <SelectItem value="ointment">Ointment</SelectItem>
                    <SelectItem value="bandage">Bandage</SelectItem>
                </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="batchNo" className="text-right">
              Batch No.
            </Label>
            <Input id="batchNo" placeholder="e.g., P001" className="col-span-3" value={batchNo} onChange={(e) => setBatchNo(e.target.value)} />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="expiryDate" className="text-right">
              Expiry Date
            </Label>
            <Input id="expiryDate" type="date" className="col-span-3" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="secondary" className="hover:bg-red-700 hover:text-white">
              Cancel
            </Button>
          </DialogClose>
          <Button type="button" onClick={handleSave}>{isEditMode ? 'Save Changes' : 'Save Medicine'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
