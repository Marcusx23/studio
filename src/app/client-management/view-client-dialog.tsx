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
import { Separator } from '@/components/ui/separator';

function InfoField({ label, value }) {
  return (
    <div className="grid grid-cols-3 gap-4 text-sm">
      <Label className="text-right text-muted-foreground">{label}</Label>
      <div className="col-span-2 font-medium">{value || 'N/A'}</div>
    </div>
  );
}

export function ViewClientDialog({ client, open, onOpenChange }) {
  if (!client) return null;

  const fullName = `${client.firstName || ''} ${client.middleName || ''} ${client.lastName || ''}`.trim();

  const isStudent = client.category === 'student';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Client Details</DialogTitle>
          <DialogDescription>
            Viewing information for {fullName}.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4 max-h-[70vh] overflow-y-auto pr-4">
          
          {/* Personal Information */}
          <div>
            <h4 className="text-md font-semibold mb-4">Personal Information</h4>
            <div className="space-y-3">
              <InfoField label="Full Name" value={fullName} />
              <InfoField label="Category" value={client.category} />
              {isStudent ? (
                <InfoField label="LRN / Student No." value={client.studentNo} />
              ) : (
                <InfoField label="Sub-Category" value={client.subCategory} />
              )}
              <InfoField label="Birthday" value={client.birthday} />
              <InfoField label="Age" value={client.age} />
              <InfoField label="Contact Number" value={client.contactNumber} />
               {isStudent && (
                <>
                    <InfoField label="Height (cm)" value={client.height} />
                    <InfoField label="Weight (kg)" value={client.weight} />
                </>
               )}
            </div>
          </div>

          <Separator />

            {isStudent && client.parents && (
                <div>
                <h4 className="text-md font-semibold mb-4">Parent/Guardian Information</h4>
                <div className="space-y-3">
                    <InfoField label="Father's Name" value={client.parents.fatherName} />
                    <InfoField label="Father's Contact" value={client.parents.fatherContact} />
                    <InfoField label="Mother's Name" value={client.parents.motherName} />
                    <InfoField label="Mother's Contact" value={client.parents.motherContact} />
                    <InfoField label="Guardian's Name" value={client.parents.guardianName} />
                    <InfoField label="Guardian's Contact" value={client.parents.guardianContact} />
                </div>
                </div>
            )}
            {!isStudent && client.emergencyContacts && (
                 <div>
                    <h4 className="text-md font-semibold mb-4">Emergency Contacts</h4>
                    <div className="space-y-3">
                        <InfoField label="Contact 1 Name" value={client.emergencyContacts.contact1?.name} />
                        <InfoField label="Contact 1 Number" value={client.emergencyContacts.contact1?.number} />
                         <Separator className="my-2"/>
                        <InfoField label="Contact 2 Name" value={client.emergencyContacts.contact2?.name} />
                        <InfoField label="Contact 2 Number" value={client.emergencyContacts.contact2?.number} />
                    </div>
                </div>
            )}

          
          {isStudent && <Separator />}

          {/* Academic Information */}
          {isStudent && client.academics && (
            <div>
              <h4 className="text-md font-semibold mb-4">Academic Information</h4>
              <div className="space-y-3">
                <InfoField label="School Level" value={client.academics.schoolLevel} />
                <InfoField label="Grade/Year Level" value={client.academics.gradeLevel} />
                {client.academics.schoolLevel === 'Senior High' && (
                  <InfoField label="Strand" value={client.academics.strand} />
                )}
                {client.academics.schoolLevel === 'College' && (
                  <InfoField label="Course" value={client.academics.course} />
                )}
                <InfoField label="Section" value={client.academics.section} />
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
