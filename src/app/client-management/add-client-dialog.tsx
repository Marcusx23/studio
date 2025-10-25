'use client';
import { useState, useEffect } from 'react';
import {
  collection,
  doc,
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
import { ArrowLeft, GraduationCap, UserSquare } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFirestore, addDocumentNonBlocking, setDocumentNonBlocking } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { Card } from '@/components/ui/card';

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
const otherSubCategories = ['Teacher', 'Staff', 'Visitor'];

export function AddClientDialog({ open, onOpenChange, client }) {
    const firestore = useFirestore();
    const { toast } = useToast();
    const [clientType, setClientType] = useState<ClientType>(null);
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState<any>({});
    
    const isEditMode = !!client;

    useEffect(() => {
        if (isEditMode && client) {
            setFormData({
                ...client,
                ...client.parents,
                ...client.academics,
                ...client.emergencyContacts,
                contactPerson1Name: client.emergencyContacts?.contact1?.name,
                contactPerson1Number: client.emergencyContacts?.contact1?.number,
                contactPerson2Name: client.emergencyContacts?.contact2?.name,
                contactPerson2Number: client.emergencyContacts?.contact2?.number,
            });
             setClientType(client.category);
             setStep(1);
        } else {
             setFormData({});
             setClientType(null);
             setStep(1);
        }

    }, [client, isEditMode, open]);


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
        } else if (!isEditMode) { // Only clear age if not in edit mode
             setFormData(prev => ({...prev, age: ''}));
        }
    }, [formData.birthday, isEditMode]);

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) {
            // Reset state when dialog is closed
            resetForm();
        }
        onOpenChange(isOpen);
    };

    const handleBack = () => {
        if (step > 1) {
            setStep(step - 1);
        } else {
            resetForm();
        }
    }

    const resetForm = () => {
        setStep(1);
        setFormData({});
        if(!isEditMode) {
            setClientType(null);
        }
    }

    const handleSave = () => {
        if (!firestore) return;
        
        const now = serverTimestamp();
        let clientData;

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
            } else {
                academics.strand = null;
            }
    
            if (schoolLevel === 'College') {
                academics.course = course || null;
            } else {
                academics.course = null;
            }


             clientData = {
                firstName: firstName || null,
                middleName: middleName || null,
                lastName: lastName || null,
                studentNo: studentNo || null,
                birthday: birthday || null,
                age: age ? Number(age) : null,
                height: height ? Number(height) : null,
                weight: weight ? Number(weight) : null,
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
                updatedAt: now,
            };

            if (!isEditMode) {
                clientData.createdAt = now;
            }

        } else if (clientType === 'other') {
            const { firstName, middleName, lastName, birthday, age, height, weight, contactNumber, subCategory, contactPerson1Name, contactPerson1Number, contactPerson2Name, contactPerson2Number } = formData;
             clientData = {
                firstName: firstName || null,
                middleName: middleName || null,
                lastName: lastName || null,
                birthday: birthday || null,
                age: age ? Number(age) : null,
                height: height ? Number(height) : null,
                weight: weight ? Number(weight) : null,
                contactNumber: contactNumber || null,
                subCategory: subCategory || null,
                emergencyContacts: {
                    contact1: {
                        name: contactPerson1Name || null,
                        number: contactPerson1Number || null,
                    },
                    contact2: {
                        name: contactPerson2Name || null,
                        number: contactPerson2Number || null,
                    }
                },
                category: 'other',
                updatedAt: now,
            };
            if (!isEditMode) {
                clientData.createdAt = now;
            }
        }

        if (isEditMode && client.id) {
            const clientDocRef = doc(firestore, 'clients', client.id);
            setDocumentNonBlocking(clientDocRef, clientData, { merge: true });
            toast({ title: 'Client Updated', description: 'The client information has been successfully updated.' });
        } else {
            const clientsCollection = collection(firestore, 'clients');
            addDocumentNonBlocking(clientsCollection, clientData);
            toast({ title: 'Client Added', description: 'The new client has been successfully added.' });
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
                    Who are you adding to the system? Select a client type to get started.
                </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
                <Card 
                    className="p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-accent hover:text-accent-foreground transition-colors"
                    onClick={() => setClientType('student')}
                >
                    <GraduationCap className="h-10 w-10 mb-2 text-primary" />
                    <h3 className="font-semibold">Student</h3>
                    <p className="text-sm text-muted-foreground">Add a student client record.</p>
                </Card>
                <Card 
                    className="p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-accent hover:text-accent-foreground transition-colors"
                    onClick={() => setClientType('other')}
                >
                    <UserSquare className="h-10 w-10 mb-2 text-primary" />
                    <h3 className="font-semibold">Other</h3>
                    <p className="text-sm text-muted-foreground">Add a teacher, staff, or visitor.</p>
                </Card>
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
                <DialogTitle className="text-center">{isEditMode ? 'Edit Student' : 'Add New Student'}</DialogTitle>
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
                        {isEditMode ? (
                           <Button type="button" onClick={handleSaveAndClose}>Save Changes</Button>
                        ) : (
                           <>
                                <Button type="button" variant="outline" onClick={handleSaveAndAddAnother}>Save & Add Another</Button>
                                <Button type="button" onClick={handleSaveAndClose}>Save & Close</Button>
                           </>
                        )}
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


    const renderOtherForm = () => {
        const progressValue = (step / 2) * 100;
        return (
            <>
                <DialogHeader>
                    <Button variant="ghost" size="icon" className="absolute left-4 top-4 h-6 w-6" onClick={handleBack}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <DialogTitle className="text-center">{isEditMode ? 'Edit Client' : 'Add New Client (Other)'}</DialogTitle>
                    <DialogDescription className="text-center">
                        {step === 1 && "Fill in the client's personal information."}
                        {step === 2 && "Fill in the emergency contact information (optional)."}
                    </DialogDescription>
                    <Progress value={progressValue} className="w-full mt-2" />
                </DialogHeader>
                <div className="py-4">
                    {step === 1 && renderOtherStep1()}
                    {step === 2 && renderOtherStep2()}
                </div>
                <DialogFooter>
                    {step === 1 && <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Close</Button>}
                    {step > 1 && <Button type="button" variant="secondary" onClick={() => setStep(step - 1)}>Back</Button>}
                    {step < 2 && <Button type="button" onClick={() => setStep(step + 1)}>Next</Button>}
                    {step === 2 && (
                         <>
                            {isEditMode ? (
                               <Button type="button" onClick={handleSaveAndClose}>Save Changes</Button>
                            ) : (
                               <>
                                    <Button type="button" variant="outline" onClick={handleSaveAndAddAnother}>Save & Add Another</Button>
                                    <Button type="button" onClick={handleSaveAndClose}>Save & Close</Button>
                               </>
                            )}
                        </>
                    )}
                </DialogFooter>
            </>
        );
    };

    const renderOtherStep1 = () => (
         <div className="grid gap-4">
            <h4 className="font-semibold">Personal Information</h4>
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="firstName" className="text-right">First Name</Label>
                <Input id="firstName" placeholder="John" className="col-span-3" required value={formData.firstName || ''} onChange={handleInputChange} />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="middleName" className="text-right">Middle Name</Label>
                <Input id="middleName" placeholder="Smith" className="col-span-3" value={formData.middleName || ''} onChange={handleInputChange} />
            </div>
                <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="lastName" className="text-right">Last Name</Label>
                <Input id="lastName" placeholder="Doe" className="col-span-3" required value={formData.lastName || ''} onChange={handleInputChange}/>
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
                <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="subCategory" className="text-right">Sub-Category</Label>
                <Select onValueChange={(value) => handleSelectChange('subCategory', value)} value={formData.subCategory}>
                    <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select sub-category" />
                    </SelectTrigger>
                    <SelectContent>
                        {otherSubCategories.map(cat => (
                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        </div>
    )

    const renderOtherStep2 = () => (
         <div className="grid gap-4">
            <h4 className="font-semibold">Contact Person (Optional)</h4>
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="contactPerson1Name" className="text-right">1. Full Name</Label>
                <Input id="contactPerson1Name" placeholder="e.g., Jane Doe" className="col-span-3" value={formData.contactPerson1Name || ''} onChange={handleInputChange} />
            </div>
                <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="contactPerson1Number" className="text-right">Contact No.</Label>
                <Input id="contactPerson1Number" placeholder="09127654321" className="col-span-3" value={formData.contactPerson1Number || ''} onChange={handleInputChange}/>
            </div>
                <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="contactPerson2Name" className="text-right">2. Full Name</Label>
                <Input id="contactPerson2Name" placeholder="e.g., John Smith" className="col-span-3" value={formData.contactPerson2Name || ''} onChange={handleInputChange} />
            </div>
                <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="contactPerson2Number" className="text-right">Contact No.</Label>
                <Input id="contactPerson2Number" placeholder="09121234567" className="col-span-3" value={formData.contactPerson2Number || ''} onChange={handleInputChange}/>
            </div>
        </div>
    );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {!clientType && !isEditMode ? renderInitialSelection() :
         clientType === 'student' ? renderStudentForm() :
         renderOtherForm()
        }
      </DialogContent>
    </Dialog>
  );
}

    
