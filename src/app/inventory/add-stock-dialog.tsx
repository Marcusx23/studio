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
import { useFirestore, addDocumentNonBlocking, updateDocumentNonBlocking, useUserProfile } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { collection, doc, serverTimestamp } from 'firebase/firestore';

export function AddStockDialog({ open, onOpenChange, medicine }) {
    const firestore = useFirestore();
    const { toast } = useToast();
    const { userProfile } = useUserProfile();
    const [quantity, setQuantity] = useState('');
    
    if (!medicine) return null;

    const handleAddStock = () => {
        if (!firestore || !quantity || !medicine.id) return;
        
        const quantityToAdd = parseInt(quantity);
        if (isNaN(quantityToAdd) || quantityToAdd <= 0) {
            toast({ variant: 'destructive', title: 'Invalid Quantity', description: 'Please enter a valid positive number.' });
            return;
        }

        const newStock = (medicine.stock || 0) + quantityToAdd;

        // 1. Update medicine stock
        const medicineDocRef = doc(firestore, 'inventory', medicine.id);
        updateDocumentNonBlocking(medicineDocRef, { stock: newStock });

        // 2. Add to stock history
        addDocumentNonBlocking(collection(firestore, 'stock_history'), {
            medicineId: medicine.id,
            medicineName: medicine.medicineName,
            quantityChange: `+${quantityToAdd}`,
            newTotalStock: newStock,
            user: userProfile?.name || "Admin User",
            date: serverTimestamp(),
            type: 'stock-in'
        });

        toast({
            title: 'Stock Added',
            description: `${quantityToAdd} units of ${medicine.medicineName} have been added.`,
        });

        setQuantity('');
        onOpenChange(false);
    };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Stock</DialogTitle>
          <DialogDescription>
            Add new stock for {medicine.medicineName}. Current stock: {medicine.stock}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="quantity" className="text-right">
              Quantity to Add
            </Label>
            <Input 
                id="quantity" 
                type="number" 
                placeholder="e.g., 50" 
                className="col-span-3"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="secondary" className="hover:bg-red-700 hover:text-white">
              Cancel
            </Button>
          </DialogClose>
          <Button type="button" onClick={handleAddStock}>Add Stock</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
