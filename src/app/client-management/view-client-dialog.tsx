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
import { User, Users, GraduationCap } from 'lucide-react';

function InfoField({ label, value }) {
  return (
    <div className="grid grid-cols-3 gap-4 items-start">
      <Label className="text-muted-foreground text-right col-span-1 pt-1">{label}</Label>
      <div className="col-span-2 font-medium break-words pt-1">{value || 'N/A'}</div>
    </div>
  );
}

export function ViewClientDialog({ client, open, onOpenChange }) {
  if (!client) return null;

  const fullName = `${client.firstName || ''} ${client.middleName || ''} ${client.lastName || ''}`.trim();
  const isStudent = client.category === 'student';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Client Details</DialogTitle>
          <DialogDescription>
            Viewing information for {fullName}.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4 max-h-[70vh] overflow-y-auto pr-4">
          
          <div className="space-y-4">
            <h4 className="flex items-center gap-2 text-md font-semibold text-primary border-b pb-2">
                <User className="h-5 w-5" />
                Personal Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
              <InfoField label="First Name" value={client.firstName} />
              <InfoField label="Middle Name" value={client.middleName} />
              <InfoField label="Last Name" value={client.lastName} />
              <InfoField label="Category" value={client.category} />
              {isStudent ? (
                <InfoField label="LRN / Student No." value={client.studentNo} />
              ) : (
                <InfoField label="Sub-Category" value={client.subCategory} />
              )}
              <InfoField label="Birthday" value={client.birthday} />
              <InfoField label="Age" value={client.age} />
              <InfoField label="Contact Number" value={client.contactNumber} />
              <InfoField label="Height (cm)" value={client.height} />
              <InfoField label="Weight (kg)" value={client.weight} />
            </div>
          </div>

          {isStudent && client.parents && (
            <div className="space-y-4">
                <h4 className="flex items-center gap-2 text-md font-semibold text-primary border-b pb-2">
                    <Users className="h-5 w-5" />
                    Parent/Guardian Information
                </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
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
            <div className="space-y-4">
              <h4 className="flex items-center gap-2 text-md font-semibold text-primary border-b pb-2">
                <Users className="h-5 w-5" />
                Emergency Contacts
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                 <div className="space-y-4 text-sm">
                    <p className="font-medium mb-2">Contact Person 1</p>
                    <div className="space-y-3 pl-4 border-l">
                        <InfoField label="Name" value={client.emergencyContacts.contact1?.name} />
                        <InfoField label="Number" value={client.emergencyContacts.contact1?.number} />
                    </div>
                </div>
                <div className="space-y-4 text-sm">
                    <p className="font-medium mb-2">Contact Person 2</p>
                    <div className="space-y-3 pl-4 border-l">
                        <InfoField label="Name" value={client.emergencyContacts.contact2?.name} />
                        <InfoField label="Number" value={client.emergencyContacts.contact2?.number} />
                    </div>
                </div>
              </div>
            </div>
          )}

          {isStudent && client.academics && (
            <div className="space-y-4">
                <h4 className="flex items-center gap-2 text-md font-semibold text-primary border-b pb-2">
                    <GraduationCap className="h-5 w-5" />
                    Academic Information
                </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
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
            <Button type="button">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
