'use client';
import { useState, useEffect, useMemo } from 'react';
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
import { useFirestore, updateDocumentNonBlocking, useUserProfile, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { CompleteAppointmentDialog } from './complete-appointment-dialog';
import { Printer, HeartPulse } from 'lucide-react';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';


export function PrescriptionDialog({ open, onOpenChange, appointment, onComplete, mode = 'edit' }) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const { userProfile } = useUserProfile();
  const [recommendation, setRecommendation] = useState('');
  const [isCompleteConfirmationOpen, setCompleteConfirmationOpen] = useState(false);

  const clientDocRef = useMemoFirebase(() => {
    if (!firestore || !appointment?.clientId) return null;
    return doc(firestore, 'clients', appointment.clientId);
  }, [firestore, appointment?.clientId]);

  const { data: clientData } = useDoc(clientDocRef);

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
    const printWindow = window.open('', '_blank', 'height=800,width=600');
    if (printWindow) {
      printWindow.document.write('<html><head><title>Print Prescription</title>');
      printWindow.document.write(`
        <style>
          body { font-family: 'Times New Roman', Times, serif; margin: 0; padding: 0; }
          .prescription-container { width: 90%; margin: auto; padding: 2rem; }
          .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 1rem; margin-bottom: 2rem; display: flex; flex-direction: column; align-items: center; gap: 0.25rem; }
          .logo { display: flex; align-items: center; gap: 0.5rem; }
          .doctor-name { font-size: 1.5rem; font-weight: bold; margin: 0; }
          .doctor-role { font-size: 1rem; color: #555; margin: 0; }
          .clinic-name { font-size: 1.2rem; font-weight: bold; }
          .tagline { font-size: 0.9rem; color: #777; margin: 0; }
          .patient-info { display: flex; justify-content: space-between; margin-bottom: 2rem; padding-bottom: 1rem; border-bottom: 1px solid #ccc; }
          .patient-info div { font-size: 1rem; }
          .contact-person { margin-top: 1rem; }
          .rx-symbol { font-size: 3rem; font-weight: bold; float: left; margin-right: 1rem; }
          .recommendation-body { margin-top: 1rem; font-size: 1rem; white-space: pre-wrap; line-height: 1.6; min-height: 200px; }
          .signature-line { border-top: 1px solid #000; width: 60%; margin-top: 4rem; text-align: center; padding-top: 0.5rem; font-size: 0.9rem; color: #333; }
        </style>
      `);
      printWindow.document.write('</head><body>');
      printWindow.document.write('<div class="prescription-container">');
      
      printWindow.document.write('<div class="header">');
      printWindow.document.write('<div class="logo"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-heart-pulse"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.71-.71.71.71H15l.71-.71.71.71H21.8"/></svg><span class="clinic-name">MediPredict</span></div>');
      printWindow.document.write(`<div class="tagline">Proactive School Health</div>`);
      printWindow.document.write('</div>');

      printWindow.document.write('<div class="patient-info">');
      printWindow.document.write(`<div><strong>Patient:</strong> ${appointment.clientName}</div>`);
      printWindow.document.write(`<div><strong>Date:</strong> ${new Date().toLocaleDateString()}</div>`);
      printWindow.document.write('</div>');

      if (clientData?.parents?.guardianName || clientData?.parents?.fatherName || clientData?.parents?.motherName) {
        const contactPersonName = clientData.parents.guardianName || clientData.parents.fatherName || clientData.parents.motherName;
        const contactPersonNumber = clientData.parents.guardianContact || clientData.parents.fatherContact || clientData.parents.motherContact;
        printWindow.document.write('<div class="contact-person">');
        printWindow.document.write(`<strong>Contact Person:</strong> ${contactPersonName} (${contactPersonNumber || 'No contact info'})`);
        printWindow.document.write('</div>');
      }

      printWindow.document.write('<div style="margin-top: 2rem;">');
      printWindow.document.write('<div class="rx-symbol">Rx</div>');
      printWindow.document.write('<div class="recommendation-body">');
      printWindow.document.write(recommendation.replace(/\n/g, '<br>'));
      printWindow.document.write('</div>');
      printWindow.document.write('</div>');

      printWindow.document.write('<div style="display: flex; justify-content: flex-end; clear: both;">');
      printWindow.document.write('<div class="signature-line">');
      printWindow.document.write(`${userProfile?.name || 'Attending Doctor/Admin'}<br>`);
      if (userProfile?.licenseNumber) {
        printWindow.document.write(`License No: ${userProfile.licenseNumber}<br>`);
      }
      printWindow.document.write('Signature over Printed Name');
      printWindow.document.write('</div>');
      printWindow.document.write('</div>');

      printWindow.document.write('</div>');
      printWindow.document.write('</body></html>');
      printWindow.document.close();
      printWindow.focus();
      
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    }
  };

  if (!appointment) return null;
  const isViewMode = mode === 'view';

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl">
          {isViewMode ? (
             <div className="p-6 font-serif">
                <VisuallyHidden>
                  <DialogTitle>View Recommendation</DialogTitle>
                  <DialogDescription>
                    Viewing recommendation or prescription for {appointment.clientName}.
                  </DialogDescription>
                </VisuallyHidden>
                <div className="text-center border-b-2 border-black pb-4 mb-8">
                    <div className="flex items-center justify-center gap-2">
                         <HeartPulse className="h-8 w-8 text-primary" />
                         <h1 className="text-2xl font-bold">MediPredict</h1>
                    </div>
                    <p className="text-sm text-gray-600">Proactive School Health</p>
                </div>

                <div className="flex justify-between text-sm mb-8 pb-4 border-b">
                    <div><strong>Patient:</strong> {appointment.clientName}</div>
                    <div><strong>Date:</strong> {new Date().toLocaleDateString()}</div>
                </div>

                <div className="flex">
                    <div className="text-5xl font-bold mr-4">Rx</div>
                    <div className="border-l-2 pl-4 flex-grow">
                        <p className="whitespace-pre-wrap leading-relaxed text-base min-h-[150px]">{recommendation || 'No recommendation provided.'}</p>
                    </div>
                </div>

                <div className="flex justify-end mt-16">
                    <div className="text-center w-2/3">
                        <div className="border-t border-black pt-2">
                             <p className="font-semibold">{userProfile?.name || 'Attending Doctor/Admin'}</p>
                            {userProfile?.licenseNumber && <p className="text-xs">License No: ${userProfile.licenseNumber}</p>}
                            <p className="text-xs text-gray-500">Signature over Printed Name</p>
                        </div>
                    </div>
                </div>
                <DialogFooter className="mt-8 pt-4 border-t">
                    <Button variant="secondary" onClick={() => onOpenChange(false)}>Close</Button>
                    <Button onClick={handlePrint}><Printer className="mr-2 h-4 w-4" /> Print</Button>
                </DialogFooter>
            </div>
          ) : (
            <>
                <DialogHeader>
                    <DialogTitle>Add/Edit Recommendation</DialogTitle>
                    <DialogDescription>
                    Add a recommendation or prescription for
                    <br />
                    <span className="font-semibold text-primary text-lg">{appointment.clientName}</span>
                     {clientData && (
                        <div className="text-xs text-muted-foreground mt-1">
                            Age: {clientData.age} | LRN/ID: {clientData.studentNo || 'N/A'} | Contact: {clientData.contactNumber || 'N/A'}
                        </div>
                    )}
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
                    <div className='flex-grow' />
                    <Button variant="secondary" onClick={() => onOpenChange(false)} className="hover:bg-red-700 hover:text-white">
                    Cancel
                    </Button>
                    <Button onClick={handleOpenCompleteConfirm}>Save &amp; Complete</Button>
                </DialogFooter>
            </>
          )}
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
