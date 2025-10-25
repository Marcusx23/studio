'use client';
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
import { User, Stethoscope, Pill, MessageSquare, Hospital } from 'lucide-react';

function InfoField({ label, value }) {
  return (
    <div className="grid grid-cols-3 gap-4 items-start">
      <Label className="text-muted-foreground text-right col-span-1 pt-1">{label}</Label>
      <div className="col-span-2 font-medium break-words pt-1">{value || 'N/A'}</div>
    </div>
  );
}

export function ViewConsultationDialog({ consultation, open, onOpenChange }) {
  if (!consultation) return null;

  const consultationDate = consultation.dateTime?.seconds 
    ? new Date(consultation.dateTime.seconds * 1000).toLocaleString() 
    : 'N/A';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Consultation Details</DialogTitle>
          <DialogDescription>
            Viewing consultation for {consultation.clientName} on {consultationDate}.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4 max-h-[70vh] overflow-y-auto pr-4">
          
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
