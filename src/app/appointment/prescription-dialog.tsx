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
import { Printer } from 'lucide-react';

export function PrescriptionDialog({ open, onOpenChange, appointment, onComplete }) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [recommendation, setRecommendation] = useState('');
  const [isCompleteConfirmationOpen, setCompleteConfirmationOpen] = useState(false);

  useEffect(() => {
    if (appointment) {
      setRecommendation(appointment.recommendation || '');
    } else {
      setRecommendation('');
    }
  }, [appointment]);
  
  const handleOpenCompleteConfirm = () => {
    handleSave(true);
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
    onComplete(appointment.id); // Notify parent to remove from recommendation list
    onOpenChange(false);
  }

  const handleSave = (silent = false) => {
    if (!firestore || !appointment?.id) return;

    const appointmentDocRef = doc(firestore, 'appointments', appointment.id);
    const dataToUpdate: { recommendation: string } = { recommendation };
    
    updateDocumentNonBlocking(appointmentDocRef, dataToUpdate);

    if(!silent) {
        toast({
          title: 'Recommendation Saved',
          description: `Recommendation for ${appointment.clientName} has been saved.`,
        });
    }
  };
  
  const handlePrint = () => {
    const printWindow = window.open('', '_blank', 'height=600,width=800');
    if (printWindow) {
      printWindow.document.write('<html><head><title>Print Recommendation</title>');
      printWindow.document.write(`
        <style>
          body { font-family: sans-serif; }
          .container { padding: 2rem; }
          h1 { font-size: 1.5rem; margin-bottom: 0.5rem; }
          h2 { font-size: 1.2rem; color: #333; margin-bottom: 1rem; }
          pre { white-space: pre-wrap; font-family: sans-serif; font-size: 1rem; border: 1px solid #ccc; padding: 1rem; border-radius: 0.5rem; }
        </style>
      `);
      printWindow.document.write('</head><body>');
      printWindow.document.write('<div class="container">');
      printWindow.document.write(`<h1>Recommendation for ${appointment.clientName}</h1>`);
      printWindow.document.write(`<h2>Date: ${new Date().toLocaleDateString()}</h2>`);
      printWindow.document.write(`<pre>${recommendation}</pre>`);
      printWindow.document.write('</div>');
      printWindow.document.write('</body></html>');
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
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
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
            <div className='flex-grow' />
            <Button variant="secondary" onClick={() => onOpenChange(false)} className="hover:bg-red-700 hover:text-white">
              Cancel
            </Button>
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
