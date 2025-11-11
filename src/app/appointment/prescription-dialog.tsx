'use client';
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useFirestore, updateDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { CompleteAppointmentDialog } from './complete-appointment-dialog';

export function PrescriptionDialog({ open, onOpenChange, appointment }) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [recommendation, setRecommendation] = useState('');
  const [isCompleteConfirmationOpen, setCompleteConfirmationOpen] = useState(false);

  useEffect(() => {
    if (appointment) {
      setRecommendation(appointment.recommendation || '');
    }
  }, [appointment]);
  
  const handleJustSave = () => {
    handleSave(false);
  }

  const handleOpenCompleteConfirm = () => {
    handleSave(false, true); // Save recommendation first silently
    setCompleteConfirmationOpen(true);
  }
  
  const handleConfirmComplete = () => {
     if (!firestore || !appointment?.id) return;
    const appointmentDocRef = doc(firestore, 'appointments', appointment.id);
    updateDocumentNonBlocking(appointmentDocRef, { status: 'completed' });
    toast({
        title: 'Appointment Completed',
        description: `The appointment for ${appointment.clientName} has been marked as complete.`
    });
    setCompleteConfirmationOpen(false);
    onOpenChange(false);
  }

  const handleSave = async (complete = false, silent = false) => {
    if (!firestore || !appointment?.id) return;

    const appointmentDocRef = doc(firestore, 'appointments', appointment.id);
    const dataToUpdate: { recommendation: string; status?: string } = { recommendation };
    
    let toastTitle = 'Recommendation Saved';
    let toastDescription = `Recommendation for ${appointment.clientName} has been saved.`;

    if (complete) {
      dataToUpdate.status = 'completed';
      toastTitle = 'Appointment Completed';
      toastDescription = `The appointment for ${appointment.clientName} has been marked as complete.`;
    }

    updateDocumentNonBlocking(appointmentDocRef, dataToUpdate);

    if(!silent) {
        toast({
          title: toastTitle,
          description: toastDescription,
        });
    }

    if (!complete) {
        onOpenChange(false);
    }
  };

  if (!appointment) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add/Edit Recommendation</DialogTitle>
            <DialogDescription>
              Add a recommendation or prescription for
              <br />
              <span className="font-semibold text-primary text-lg">{appointment.clientName}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-2">
            <Label htmlFor="recommendation">Recommendation</Label>
            <Textarea
              id="recommendation"
              value={recommendation}
              onChange={(e) => setRecommendation(e.target.value)}
              placeholder="Enter recommendation, prescription, or notes here..."
              className="h-40"
            />
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => onOpenChange(false)} className="hover:bg-red-700 hover:text-white">
              Cancel
            </Button>
            <Button variant="outline" onClick={handleJustSave}>Save Recommendation</Button>
            <Button onClick={handleOpenCompleteConfirm}>Save &amp; Complete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <CompleteAppointmentDialog
        open={isCompleteConfirmationOpen}
        onOpenChange={setCompleteConfirmationOpen}
        onConfirm={handleConfirmComplete}
        clientName={appointment.clientName}
      />
    </>
  );
}
