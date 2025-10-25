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
import { User, Stethoscope, Pill, Hospital, History, Printer } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

function InfoField({ label, value }) {
  return (
    <div className="grid grid-cols-3 gap-4 items-start">
      <Label className="text-muted-foreground text-right col-span-1 pt-1">{label}</Label>
      <div className="col-span-2 font-medium break-words pt-1">{value || 'N/A'}</div>
    </div>
  );
}

export function ViewConsultationDialog({ consultation, open, onOpenChange, totalConsultations, allConsultations }) {
  if (!consultation) return null;

  const handlePrint = (cardId: string) => {
    const printContents = document.getElementById(cardId)?.innerHTML;
    const originalContents = document.body.innerHTML;
    if (printContents) {
      document.body.innerHTML = printContents;
      window.print();
      document.body.innerHTML = originalContents;
      // Re-trigger dialog open state if needed, as body is replaced
      window.location.reload(); 
    }
  };

  const consultationDate = consultation.dateTime?.seconds 
    ? new Date(consultation.dateTime.seconds * 1000).toLocaleString() 
    : 'N/A';
    
  const clientConsultationHistory = useMemo(() => {
    return allConsultations
      .filter(c => c.clientId === consultation.clientId)
      .sort((a, b) => (b.dateTime?.seconds || 0) - (a.dateTime?.seconds || 0));
  }, [allConsultations, consultation.clientId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl print-hidden">
        <DialogHeader>
          <DialogTitle>Consultation Details</DialogTitle>
          <DialogDescription>
            Viewing consultation for {consultation.clientName} on {consultationDate}.
          </DialogDescription>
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
                      <InfoField label="Client Name" value={consultation.clientName} />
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
                                <Card>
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
                                    <CardFooter className="print-hidden">
                                        <Button variant="outline" size="sm" onClick={() => handlePrint(`consultation-card-${hist.id}`)}>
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

        <DialogFooter>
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
