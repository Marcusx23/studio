'use client';
import { useState, useEffect } from 'react';
import {
  collection,
  serverTimestamp,
} from 'firebase/firestore';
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
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFirestore, addDocumentNonBlocking } from '@/firebase';

type ClientType = 'student' | 'other' | null;
type SchoolLevel = 'Elementary' | 'Junior High' | 'Senior High' | 'College' | '';

const calculateAge = (birthday: string) => {
    if (!birthday) return '';
    const birthDate = new Date(birthday);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age.toString();
};

const gradeLevels = {
    'Elementary': ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6'],
    'Junior High': ['Grade 7', 'Grade 8', 'Grade 9', 'Grade 10'],
    'Senior High': ['Grade 11', 'Grade 12'],
    'College': ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'],
};

const seniorHighStrands = ['TechPro', 'TVL', 'ABM', 'BE', 'ASSH', 'HUMSS', 'STEM'];


export function AddClientDialog({ open, onOpenChange }) {
    const firestore = useFirestore();
    const [clientType, setClientType] = useState<ClientType>(null);
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState<any>({});

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { id, value } = e.target;
        setFormData(prev => ({ ...prev, [id]: value }));
    };

    const handleSelectChange = (id: string, value: string) => {
        setFormData(prev => ({ ...prev, [id]: value }));
    };


    useEffect(() => {
        if (formData.birthday) {
            setFormData(prev => ({...prev, age: calculateAge(formData.birthday)}));
        } else {
             setFormData(prev => ({...prev, age: ''}));
        }
    }, [formData.birthday]);

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) {
            // Reset state when dialog is closed
            setClientType(null);
            setStep(1);
            setFormData({});
        }
        onOpenChange(isOpen);
    };

    const handleBack = () => {
        if (step > 1) {
            setStep(step - 1);
        } else {
            setClientType(null);
        }
    }

    const resetForm = () => {
        setStep(1);
        setFormData({});
    }

    const handleSave = () => {
        if (!firestore) return;
        const clientsCollection = collection(firestore, 'clients');
        const now = serverTimestamp();

        if (clientType === 'student') {
            const { 
                firstName, middleName, lastName, studentNo, birthday, age, height, weight, contactNumber,
                fatherName, fatherContact, motherName, motherContact, guardianName, guardianContact,
                schoolLevel, gradeLevel, strand, course, section
            } = formData;
            
            const academics: any = {
                schoolLevel: schoolLevel || null,
                gradeLevel: gradeLevel || null,
                section: section || null,
            };

            if (schoolLevel === 'Senior High') {
                academics.strand = strand || null;
            }
            if (schoolLevel === 'College') {
                academics.course = course || null;
            }

            const studentData = {
                firstName: firstName || null,
                middleName: middleName || null,
                lastName: lastName || null,
                studentNo: studentNo || null,
                birthday: birthday || null,
                age: age || null,
                height: height || null,
                weight: weight || null,
                contactNumber: contactNumber || null,
                parents: { 
                    fatherName: fatherName || null, 
                    fatherContact: fatherContact || null, 
                    motherName: motherName || null, 
                    motherContact: motherContact || null, 
                    guardianName: guardianName || null, 
                    guardianContact: guardianContact || null
                },
                academics,
                category: 'student',
                createdAt: now,
                updatedAt: now,
            };

            addDocumentNonBlocking(clientsCollection, studentData);

        } else if (clientType === 'other') {
            const { firstName, lastName, employeeId, department } = formData;
            const otherClientData = {
                firstName: firstName || null,
                lastName: lastName || null,
                name: `${firstName} ${lastName}`,
                employeeId: employeeId || null,
                department: department || null,
                category: 'other',
                createdAt: now,
                updatedAt: now,
            };
             addDocumentNonBlocking(clientsCollection, otherClientData);
        }
    }

    const handleSaveAndClose = () => {
        handleSave();
        onOpenChange(false);
    }
    
    const handleSaveAndAddAnother = () => {
        handleSave();
        resetForm();
    }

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

    const renderStudentForm = () => {
        const progressValue = (step / 3) * 100;
       return (
        <>
            <DialogHeader>
                 <Button variant="ghost" size="icon" className="absolute left-4 top-4 h-6 w-6" onClick={handleBack}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <DialogTitle className="text-center">Add New Student</DialogTitle>
                <DialogDescription className="text-center">
                    {step === 1 && "Fill in the student's personal information."}
                    {step === 2 && "Fill in the parent or guardian's information."}
                    {step === 3 && "Fill in the student's academic information."}
                </DialogDescription>
                 <Progress value={progressValue} className="w-full mt-2" />
            </DialogHeader>
            <div className="py-4">
                {step === 1 && renderStudentStep1()}
                {step === 2 && renderStudentStep2()}
                {step === 3 && renderAcademicStep()}
            </div>
            <DialogFooter>
                {step > 1 && <Button type="button" variant="secondary" onClick={() => setStep(step -1)}>Back</Button>}
                {step < 3 && <Button type="button" onClick={() => setStep(step + 1)}>Next</Button>}
                {step === 3 && (
                    <>
                        <Button type="button" variant="outline" onClick={handleSaveAndAddAnother}>Save & Add Another</Button>
                        <Button type="button" onClick={handleSaveAndClose}>Save & Close</Button>
                    </>
                )}
            </DialogFooter>
        </>
       )
    };

    const renderStudentStep1 = () => (
         <div className="grid gap-4">
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="firstName" className="text-right">First Name</Label>
                <Input id="firstName" placeholder="Juan" className="col-span-3" required value={formData.firstName || ''} onChange={handleInputChange} />
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="middleName" className="text-right">Middle Name</Label>
                <Input id="middleName" placeholder="Dela" className="col-span-3" value={formData.middleName || ''} onChange={handleInputChange} />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="lastName" className="text-right">Last Name</Label>
                <Input id="lastName" placeholder="Cruz" className="col-span-3" required value={formData.lastName || ''} onChange={handleInputChange}/>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="studentNo" className="text-right">LRN/Student No.</Label>
                <Input id="studentNo" placeholder="2021-0001" className="col-span-3" required value={formData.studentNo || ''} onChange={handleInputChange}/>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="birthday" className="text-right">Birthday</Label>
                <Input id="birthday" type="date" className="col-span-3" required value={formData.birthday || ''} onChange={handleInputChange}/>
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="age" className="text-right">Age</Label>
                <Input id="age" value={formData.age || ''} className="col-span-3 bg-muted" readOnly />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="height" className="text-right">Height (cm)</Label>
                <Input id="height" type="number" placeholder="165" className="col-span-3" value={formData.height || ''} onChange={handleInputChange}/>
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="weight" className="text-right">Weight (kg)</Label>
                <Input id="weight" type="number" placeholder="58" className="col-span-3" value={formData.weight || ''} onChange={handleInputChange}/>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="contactNumber" className="text-right">Contact No.</Label>
                <Input id="contactNumber" placeholder="09123456789" className="col-span-3" value={formData.contactNumber || ''} onChange={handleInputChange}/>
            </div>
        </div>
    );

    const renderStudentStep2 = () => (
         <div className="grid gap-4">
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="fatherName" className="text-right">Father's Name</Label>
                <Input id="fatherName" placeholder="e.g., Juan Doe Sr." className="col-span-3" value={formData.fatherName || ''} onChange={handleInputChange}/>
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="fatherContact" className="text-right">Father's Contact</Label>
                <Input id="fatherContact" placeholder="09123456789" className="col-span-3" value={formData.fatherContact || ''} onChange={handleInputChange}/>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="motherName" className="text-right">Mother's Name</Label>
                <Input id="motherName" placeholder="e.g., Maria Doe" className="col-span-3" value={formData.motherName || ''} onChange={handleInputChange}/>
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="motherContact" className="text-right">Mother's Contact</Label>
                <Input id="motherContact" placeholder="09123456788" className="col-span-3" value={formData.motherContact || ''} onChange={handleInputChange}/>
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="guardianName" className="text-right">Guardian's Name</Label>
                <Input id="guardianName" placeholder="e.g., Jane Smith" className="col-span-3" value={formData.guardianName || ''} onChange={handleInputChange}/>
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="guardianContact" className="text-right">Guardian's Contact</Label>
                <Input id="guardianContact" placeholder="09123456787" className="col-span-3" value={formData.guardianContact || ''} onChange={handleInputChange}/>
            </div>
        </div>
    );

     const renderAcademicStep = () => (
        <div className="grid gap-4">
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="schoolLevel" className="text-right">School Level</Label>
                <Select onValueChange={(value: SchoolLevel) => handleSelectChange('schoolLevel', value)} value={formData.schoolLevel}>
                    <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select school level" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Elementary">Elementary</SelectItem>
                        <SelectItem value="Junior High">Junior High</SelectItem>
                        <SelectItem value="Senior High">Senior High</SelectItem>
                        <SelectItem value="College">College</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            {formData.schoolLevel && (
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="gradeLevel" className="text-right">
                        {formData.schoolLevel === 'Senior High' ? 'Grade Level' : (formData.schoolLevel === 'College' ? 'Year Level' : 'Grade Level')}
                    </Label>
                    <Select onValueChange={(value) => handleSelectChange('gradeLevel', value)} value={formData.gradeLevel}>
                        <SelectTrigger className="col-span-3">
                            <SelectValue placeholder={`Select ${formData.schoolLevel === 'College' ? 'year' : 'grade'}`} />
                        </SelectTrigger>
                        <SelectContent>
                            {(gradeLevels[formData.schoolLevel] || []).map(level => (
                                <SelectItem key={level} value={level}>{level}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            )}
             {formData.schoolLevel === 'Senior High' && (
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="strand" className="text-right">Strand</Label>
                    <Select onValueChange={(value) => handleSelectChange('strand', value)} value={formData.strand}>
                        <SelectTrigger className="col-span-3">
                            <SelectValue placeholder="Select strand" />
                        </SelectTrigger>
                        <SelectContent>
                            {seniorHighStrands.map(strand => (
                                <SelectItem key={strand} value={strand}>{strand}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            )}
            {formData.schoolLevel === 'College' && (
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="course" className="text-right">Course</Label>
                    <Input id="course" placeholder="e.g., BS in Computer Science" className="col-span-3" value={formData.course || ''} onChange={handleInputChange}/>
                </div>
            )}
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="section" className="text-right">Section</Label>
                <Input id="section" placeholder="e.g., A, B, C" className="col-span-3" value={formData.section || ''} onChange={handleInputChange}/>
            </div>
        </div>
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
                    <Input id="firstName" placeholder="John" className="col-span-3" value={formData.firstName || ''} onChange={handleInputChange} />
                </div>
                 <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="lastName" className="text-right">Last Name</Label>
                    <Input id="lastName" placeholder="Doe" className="col-span-3" value={formData.lastName || ''} onChange={handleInputChange}/>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="employeeId" className="text-right">Employee ID</Label>
                    <Input id="employeeId" placeholder="e.g., EMP-001" className="col-span-3" value={formData.employeeId || ''} onChange={handleInputChange} />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="department" className="text-right">Department</Label>
                    <Input id="department" placeholder="e.g., Mathematics" className="col-span-3" value={formData.department || ''} onChange={handleInputChange}/>
                </div>
            </div>
            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="secondary">
                        Cancel
                    </Button>
                </DialogClose>
                <Button type="button" onClick={handleSaveAndClose}>Save Client</Button>
            </DialogFooter>
        </>
    );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {!clientType ? renderInitialSelection() :
         clientType === 'student' ? renderStudentForm() :
         renderOtherForm()
        }
      </DialogContent>
    </Dialog>
  );
}
