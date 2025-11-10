'use client';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export function DuplicateClientDialog({ open, onOpenChange, onConfirm, clientInfo }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Duplicate Client Found</AlertDialogTitle>
          <AlertDialogDescription>
            A client with the LRN/Student No. <span className="font-semibold">{clientInfo?.studentNo}</span> already exists:
             <br />
            <span className="font-semibold text-lg my-2 inline-block uppercase text-destructive">{clientInfo?.name}</span>
            <br />
            Are you sure you want to create a new record for this client?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>
            Yes, Create New Record
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

    