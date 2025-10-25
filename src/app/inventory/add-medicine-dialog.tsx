'use client';
import { useState } from 'react';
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
import { useFirestore, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';


export function AddMedicineDialog({ open, onOpenChange }) {
    const firestore = useFirestore();
    const { toast } = useToast();
    const [medicineName, setMedicineName] = useState('');
    const [stock, setStock] = useState('');
    const [type, setType] = useState('');
    const [batchNo, setBatchNo] = useState('');
    const [expiryDate, setExpiryDate] = useState('');

    const resetForm = () => {
        setMedicineName('');
        setStock('');
        setType('');
        setBatchNo('');
        setExpiryDate('');
    };

    const handleSave = () => {
        if (!firestore || !medicineName || !stock || !expiryDate) {
            toast({
                variant: 'destructive',
                title: 'Missing Information',
                description: 'Please fill out all required fields.',
            });
            return;
        }

        const inventoryCollection = collection(firestore, 'inventory');
        addDocumentNonBlocking(inventoryCollection, {
            medicineName,
            stock: parseInt(stock, 10),
            type,
            batchNo,
            expiryDate,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        });

        toast({
            title: 'Medicine Added',
            description: `${medicineName} has been added to the inventory.`,
        });

        resetForm();
        onOpenChange(false);
    };


  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
        if (!isOpen) resetForm();
        onOpenChange(isOpen);
    }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Medicine</DialogTitle>
          <DialogDescription>
            Fill in the details below to add a new medicine to the inventory.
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
            <Button type="button" variant="secondary">
              Cancel
            </Button>
          </DialogClose>
          <Button type="button" onClick={handleSave}>Save Medicine</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
