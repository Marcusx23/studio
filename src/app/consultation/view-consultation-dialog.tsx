'use client';
import { useMemo } from 'react';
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
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { User, Stethoscope, Pill, Hospital, History, Printer, HeartPulse, CheckCircle } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useDoc, useFirestore, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { doc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

function InfoField({ label, value }) {
  return (
    <div className="grid grid-cols-3 gap-4 items-start">
      <Label className="text-muted-foreground text-right col-span-1 pt-1">{label}</Label>
      <div className="col-span-2 font-medium break-words pt-1">{value || 'N/A'}</div>
    </div>
  );
}

export function ViewConsultationDialog({ consultation, open, onOpenChange, totalConsultations, allConsultations, currentUserProfile }) {
  const firestore = useFirestore();
  const { toast } = useToast();

  const clientDocRef = useMemoFirebase(() => {
    if (!firestore || !consultation?.clientId) return null;
    return doc(firestore, 'clients', consultation.clientId);
  }, [firestore, consultation?.clientId]);

  const { data: clientData } = useDoc(clientDocRef);

  if (!consultation) return null;
  
  const handleApprove = () => {
    if (!firestore || !consultation?.id) return;
    const consultationDocRef = doc(firestore, 'consultations', consultation.id);
    updateDocumentNonBlocking(consultationDocRef, {
        status: 'approved',
        updatedAt: serverTimestamp(),
    });
    toast({
        title: 'Consultation Approved',
        description: `The consultation for ${consultation.clientName} has been approved.`
    });
    onOpenChange(false);
  };

  const handlePrint = (hist) => {
    const consultationToPrint = hist || consultation;
    
    const width = 800;
    const height = 800;
    const left = (window.screen.width / 2) - (width / 2);
    const top = (window.screen.height / 2) - (height / 2);

    const printWindow = window.open('', '_blank', `height=${height},width=${width},left=${left},top=${top}`);
    if (printWindow) {
      printWindow.document.write('<html><head><title>Print Consultation</title>');
      printWindow.document.write(`
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; line-height: 1.5; color: #333; }
          .report-container { width: 80%; margin: 2rem auto; padding: 2rem; border-radius: 0.5rem; }
          @media print {
            body { margin: 0; }
            .report-container {
              border: 1px solid #e2e8f0;
              width: 80%;
              margin: 0 auto;
              padding: 2rem;
              box-shadow: none;
            }
          }
          .header { display: flex; align-items: center; gap: 0.75rem; border-bottom: 1px solid #e2e8f0; padding-bottom: 1rem; margin-bottom: 1.5rem; }
          .header h1 { font-size: 1.5rem; font-weight: 600; margin: 0; }
          .header p { font-size: 0.875rem; color: #64748b; margin: 0; }
          .section-title { font-size: 1.125rem; font-weight: 600; color: #00796B; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.5rem; margin-top: 2rem; margin-bottom: 1rem; }
          .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem 2rem; }
          .info-field { display: flex; flex-direction: column; }
          .info-field label { font-size: 0.875rem; color: #64748b; margin-bottom: 0.25rem; }
          .info-field p { font-size: 1rem; font-weight: 500; margin: 0; }
          .symptoms-list { display: flex; flex-wrap: wrap; gap: 0.5rem; }
          .symptom-badge { background-color: #f1f5f9; color: #334155; padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.875rem; }
          .footer { text-align: center; margin-top: 3rem; font-size: 0.75rem; color: #94a3b8; }
        </style>
      `);
      printWindow.document.write('</head><body>');
      
      const consultationDateStr = consultationToPrint.dateTime?.seconds 
        ? new Date(consultationToPrint.dateTime.seconds * 1000).toLocaleString() 
        : 'N/A';

      printWindow.document.write(`
        <div class="report-container">
          <div class="header">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#00796B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
            <div>
              <h1>MediPredict</h1>
              <p>Proactive School Health</p>
            </div>
          </div>

          <h2 class="section-title">Client Information</h2>
          <div class="info-grid">
            <div class="info-field"><label>Full Name</label><p>${clientData?.firstName || ''} ${clientData?.lastName || ''}</p></div>
            <div class="info-field"><label>Category</label><p>${clientData?.category || 'N/A'}</p></div>
            ${clientData?.studentNo ? `<div class="info-field"><label>Student No.</label><p>${clientData.studentNo}</p></div>` : ''}
            ${clientData?.academics?.gradeLevel ? `<div class="info-field"><label>Grade/Year</label><p>${clientData.academics.gradeLevel}</p></div>` : ''}
            ${clientData?.academics?.section ? `<div class="info-field"><label>Section</label><p>${clientData.academics.section}</p></div>` : ''}
            <div class="info-field"><label>Birthday</label><p>${clientData?.birthday || 'N/A'}</p></div>
            <div class="info-field"><label>Age</label><p>${clientData?.age || 'N/A'}</p></div>
          </div>

          <h2 class="section-title">Consultation Details</h2>
          <div class="info-grid">
              <div class="info-field" style="grid-column: 1 / -1;"><label>Consultation Date</label><p>${consultationDateStr}</p></div>
              <div class="info-field"><label>Attending</label><p>${consultationToPrint.createdBy || 'N/A'}</p></div>
              <div class="info-field"><label>Diagnosis</label><p>${consultationToPrint.diagnosis || 'N/A'}</p></div>
              <div class="info-field" style="grid-column: 1 / -1;">
                  <label>Symptoms</label>
                  <div class="symptoms-list">
                      ${consultationToPrint.symptoms?.length > 0 ? consultationToPrint.symptoms.map(s => `<span class="symptom-badge">${s}</span>`).join('') : '<p>N/A</p>'}
                  </div>
              </div>
          </div>
          
          <h2 class="section-title">Treatment & Remarks</h2>
          <div class="info-grid">
              <div class="info-field"><label>Medicine Given</label><p>${consultationToPrint.medicineGiven?.name || 'None'}</p></div>
              <div class="info-field"><label>Quantity</label><p>${consultationToPrint.medicineGiven?.quantity || 'N/A'}</p></div>
              <div class="info-field" style="grid-column: 1 / -1;"><label>Doctor's Remarks</label><p>${consultationToPrint.remarks || 'None'}</p></div>
              <div class="info-field"><label>Referred to Hospital</label><p>${consultationToPrint.referredToHospital ? 'Yes' : 'No'}</p></div>
          </div>

          <div class="footer">
            Generated on ${new Date().toLocaleString()}
          </div>
        </div>
      `);
      
      printWindow.document.write('</body></html>');
      printWindow.document.close();
      printWindow.focus();
      // Use a timeout to ensure content is loaded before printing
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    }
  };


  const consultationDate = consultation.dateTime?.seconds 
    ? new Date(consultation.dateTime.seconds * 1000).toLocaleString() 
    : 'N/A';
    
  const clientConsultationHistory = useMemo(() => {
    if (!allConsultations) return [];
    return allConsultations
      .filter(c => c.clientId === consultation.clientId)
      .sort((a, b) => (b.dateTime?.seconds || 0) - (a.dateTime?.seconds || 0));
  }, [allConsultations, consultation.clientId]);

  const canApprove = currentUserProfile && (currentUserProfile.role === 'Admin' || currentUserProfile.role === 'Doctor' || currentUserProfile.role === 'Nurse');
  const isDraft = consultation.status === 'draft';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl print-hidden">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <DialogTitle>Consultation Details</DialogTitle>
            <Badge variant={isDraft ? 'destructive' : 'default'} className={isDraft ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}>{consultation.status}</Badge>
          </div>
          <DialogDescription>
            Viewing consultation on {consultationDate}.
          </DialogDescription>
          <div className="pt-2">
              <div className="text-xl font-semibold text-green-600">{consultation.clientName?.toUpperCase()}</div>
              {clientData?.studentNo && <div className="text-sm text-muted-foreground">LRN/Student No: {clientData.studentNo}</div>}
          </div>
        </DialogHeader>
        
        <Tabs defaultValue="details">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="details" className="flex items-center gap-2">
                    <Stethoscope className="h-4 w-4" />
                    Current Consultation
                </TabsTrigger>
                <TabsTrigger value="history" className="flex items-center gap-2">
                    <History className="h-4 w-4" />
                    Consultation History
                </TabsTrigger>
            </TabsList>
            <TabsContent value="details">
                <ScrollArea className="h-[60vh]">
                <div className="space-y-6 py-4 pr-4">
                  <div className="space-y-4">
                    <h4 className="flex items-center gap-2 text-md font-semibold text-primary border-b pb-2">
                        <User className="h-5 w-5" />
                        Client Information
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                      <InfoField label="Client Name" value={consultation.clientName?.toUpperCase()} />
                      <InfoField label="Client Type" value={consultation.clientType} />
                      {consultation.clientDetails?.schoolLevel && <InfoField label="School Level" value={consultation.clientDetails.schoolLevel} />}
                      {consultation.clientDetails?.gradeLevel && <InfoField label="Grade/Year" value={consultation.clientDetails.gradeLevel} />}
                      {consultation.clientDetails?.section && <InfoField label="Section" value={consultation.clientDetails.section} />}
                      {consultation.clientDetails?.subCategory && <InfoField label="Sub-Category" value={consultation.clientDetails.subCategory} />}
                       <InfoField label="No. of Consultations" value={totalConsultations} />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="flex items-center gap-2 text-md font-semibold text-primary border-b pb-2">
                        <Stethoscope className="h-5 w-5" />
                        Diagnosis & Symptoms
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                        <div className="col-span-2 space-y-4">
                            <InfoField label="Consultation Date" value={consultationDate} />
                            <InfoField label="Diagnosis" value={consultation.diagnosis} />
                            <div className="grid grid-cols-3 gap-4 items-start">
                                <Label className="text-muted-foreground text-right col-span-1 pt-1">Symptoms</Label>
                                <div className="col-span-2 flex flex-wrap gap-2">
                                    {consultation.symptoms?.length > 0 ? consultation.symptoms.map(s => <Badge key={s} variant="secondary">{s}</Badge>) : 'N/A'}
                                </div>
                            </div>
                        </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="flex items-center gap-2 text-md font-semibold text-primary border-b pb-2">
                        <Pill className="h-5 w-5" />
                        Treatment & Remarks
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                        <InfoField label="Medicine Given" value={consultation.medicineGiven?.name} />
                        <InfoField label="Quantity" value={consultation.medicineGiven?.quantity} />
                         <div className="col-span-2">
                            <InfoField label="Doctor's Remarks" value={consultation.remarks} />
                        </div>
                    </div>
                  </div>
                    
                   {consultation.referredToHospital && (
                     <div className="space-y-4">
                        <h4 className="flex items-center gap-2 text-md font-semibold text-primary border-b pb-2">
                            <Hospital className="h-5 w-5" />
                            Referral
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                            <InfoField label="Referred to Hospital" value={consultation.referredToHospital ? 'Yes' : 'No'} />
                        </div>
                    </div>
                   )}
                </div>
                </ScrollArea>
            </TabsContent>
             <TabsContent value="history">
                 <ScrollArea className="h-[60vh]">
                     <div className="space-y-4 py-4 pr-4">
                        {clientConsultationHistory.map(hist => (
                            <div key={hist.id} id={`consultation-card-${hist.id}`} className="print-section">
                                <Card className={cn(
                                    "border-l-4",
                                    hist.status === 'approved' ? "border-green-500" : "border-red-500"
                                )}>
                                    <CardHeader>
                                        <div className="flex justify-between items-center">
                                            <CardTitle className="text-lg">{hist.diagnosis}</CardTitle>
                                            <p className="text-xs text-muted-foreground">{new Date(hist.dateTime.seconds * 1000).toLocaleString()}</p>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="text-sm space-y-3">
                                        <div>
                                            <p className="text-muted-foreground font-medium mb-1">Symptoms</p>
                                            <div className="flex flex-wrap gap-1">
                                                {hist.symptoms?.length > 0 ? hist.symptoms.map(s => <Badge key={s} variant="secondary">{s}</Badge>) : 'None recorded'}
                                            </div>
                                        </div>
                                        <div>
                                             <p className="text-muted-foreground font-medium">Medicine</p>
                                             <p>{hist.medicineGiven ? `${hist.medicineGiven.name} (Qty: ${hist.medicineGiven.quantity})` : 'None'}</p>
                                         </div>
                                         <div>
                                              <p className="text-muted-foreground font-medium">Remarks</p>
                                              <p>{hist.remarks || 'None'}</p>
                                         </div>
                                    </CardContent>
                                    <CardFooter>
                                        <Button variant="outline" size="sm" onClick={() => handlePrint(hist)}>
                                            <Printer className="mr-2 h-4 w-4" />
                                            Print
                                        </Button>
                                    </CardFooter>
                                </Card>
                            </div>
                        ))}
                     </div>
                 </ScrollArea>
             </TabsContent>
        </Tabs>

        <DialogFooter className="print:hidden">
          {canApprove && isDraft && (
            <Button onClick={handleApprove} className="bg-green-600 hover:bg-green-700">
                <CheckCircle className="mr-2 h-4 w-4" />
                Approve Consultation
            </Button>
          )}
          <DialogClose asChild>
            <Button type="button">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
