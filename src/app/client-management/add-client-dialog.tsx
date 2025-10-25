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
import { ArrowLeft } from 'lucide-react';

type ClientType = 'student' | 'other' | null;

export function AddClientDialog({ open, onOpenChange }) {
    const [clientType, setClientType] = useState<ClientType>(null);

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) {
            // Reset state when dialog is closed
            setClientType(null);
        }
        onOpenChange(isOpen);
    };

    const renderInitialSelection = () => (
        <>
            <DialogHeader>
                <DialogTitle>Add New Client</DialogTitle>
                <DialogDescription>
                    Select the type of client you want to add.
                </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 py-4">
                <Button variant="outline" onClick={() => setClientType('student')}>
                    Student
                </Button>
                <Button variant="outline" onClick={() => setClientType('other')}>
                    Others
                </Button>
            </div>
            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="secondary">
                        Cancel
                    </Button>
                </DialogClose>
            </DialogFooter>
        </>
    );

    const renderStudentForm = () => (
        <>
            <DialogHeader>
                 <Button variant="ghost" size="icon" className="absolute left-4 top-4 h-6 w-6" onClick={() => setClientType(null)}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <DialogTitle className="text-center">Add New Student</DialogTitle>
                <DialogDescription className="text-center">
                    Fill in the details for the new student. Click save when you're done.
                </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="firstName" className="text-right">First Name</Label>
                    <Input id="firstName" placeholder="John" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="lastName" className="text-right">Last Name</Label>
                    <Input id="lastName" placeholder="Doe" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="studentNo" className="text-right">LRN/Student No.</Label>
                    <Input id="studentNo" placeholder="2021-0001" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="gradeLevel" className="text-right">Grade Level</Label>
                    <Input id="gradeLevel" placeholder="e.g., Grade 12" className="col-span-3" />
                </div>
                 <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="section" className="text-right">Section</Label>
                    <Input id="section" placeholder="e.g., STEM-A" className="col-span-3" />
                </div>
                 <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="guardian" className="text-right">Guardian</Label>
                    <Input id="guardian" placeholder="e.g., Jane Doe" className="col-span-3" />
                </div>
            </div>
            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="secondary">
                        Cancel
                    </Button>
                </DialogClose>
                <Button type="submit">Save Student</Button>
            </DialogFooter>
        </>
    );

     const renderOtherForm = () => (
        <>
            <DialogHeader>
                 <Button variant="ghost" size="icon" className="absolute left-4 top-4 h-6 w-6" onClick={() => setClientType(null)}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <DialogTitle className="text-center">Add New Client (Other)</DialogTitle>
                <DialogDescription className="text-center">
                    Fill in the details for faculty, staff, or other clients.
                </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="firstName" className="text-right">First Name</Label>
                    <Input id="firstName" placeholder="John" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="lastName" className="text-right">Last Name</Label>
                    <Input id="lastName" placeholder="Doe" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="employeeId" className="text-right">Employee ID</Label>
                    <Input id="employeeId" placeholder="e.g., EMP-001" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="department" className="text-right">Department</Label>
                    <Input id="department" placeholder="e.g., Mathematics" className="col-span-3" />
                </div>
            </div>
            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="secondary">
                        Cancel
                    </Button>
                </DialogClose>
                <Button type="submit">Save Client</Button>
            </DialogFooter>
        </>
    );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        {!clientType ? renderInitialSelection() :
         clientType === 'student' ? renderStudentForm() :
         renderOtherForm()
        }
      </DialogContent>
    </Dialog>
  );
}
