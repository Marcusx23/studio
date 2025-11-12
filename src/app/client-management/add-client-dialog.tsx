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
import { UnsavedChangesDialog } from './unsaved-changes-dialog';
import { DuplicateClientDialog } from './duplicate-client-dialog';
import { isValidPhilippineContact } from '@/lib/validators';


type ClientType = 'student' | 'other' | null;
type SchoolLevel = 'Kinder' | 'Elementary' | 'Junior High' | 'Senior High' | 'College' | '';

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
    'Kinder': ['Kinder 1', 'Kinder 2'],
    'Elementary': ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6'],
    'Junior High': ['Grade 7', 'Grade 8', 'Grade 9', 'Grade 10'],
    'Senior High': ['Grade 11', 'Grade 12'],
    'College': ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'],
};

const seniorHighStrands = ['TechPro', 'TVL', 'ABM', 'BE', 'ASSH', 'HUMSS', 'STEM'];
const otherSubCategories = ['Teacher', 'Staff', 'Visitor'];

export function AddClientDialog({ open, onOpenChange, client, allClients }) {
    const firestore = useFirestore();
    const { toast } = useToast();
    const [clientType, setClientType] = useState<ClientType>(null);
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState<any>({});
    const [initialFormData, setInitialFormData] = useState<any>({});
    const [isUnsavedConfirmationOpen, setUnsavedConfirmationOpen] = useState(false);
    const [isDuplicateConfirmationOpen, setDuplicateConfirmationOpen] = useState(false);
    const [duplicateClientInfo, setDuplicateClientInfo] = useState<{name: string, studentNo: string} | null>(null);
    const [validationErrors, setValidationErrors] = useState<any>({});

    
    const isEditMode = !!client;

    const isStudentStep1Valid = formData.firstName && formData.lastName && formData.studentNo && formData.birthday;
    const isStudentStep3Valid = formData.schoolLevel && formData.gradeLevel;

    const isOtherStep1Valid = formData.firstName && formData.lastName && formData.birthday && formData.subCategory;

    const today = new Date().toISOString().split("T")[0];

    useEffect(() => {
        if (isEditMode && client) {
            const data = {
                ...client,
                ...client.parents,
                ...client.academics,
                ...client.emergencyContacts,
                contactPerson1Name: client.emergencyContacts?.contact1?.name,
                contactPerson1Number: client.emergencyContacts?.contact1?.number,
                contactPerson2Name: client.emergencyContacts?.contact2?.name,
                contactPerson2Number: client.emergencyContacts?.contact2?.number,
            };
            setFormData(data);
            setInitialFormData(data);
            setClientType(client.category);
            setStep(1);
        } else {
             const emptyForm = {};
             setFormData(emptyForm);
             setInitialFormData(emptyForm);
             setClientType(null);
             setStep(1);
        }
        setValidationErrors({}); // Clear errors on open
    }, [client, isEditMode, open]);

    const hasUnsavedChanges = JSON.stringify(formData) !== JSON.stringify(initialFormData);
    const hasValidationErrors = Object.values(validationErrors).some(error => !!error);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { id, value } = e.target;
        
        let processedValue = value;
        if (id === 'firstName' || id === 'middleName' || id === 'lastName') {
            processedValue = value.replace(/[0-9]/g, '');
        } else if (id.toLowerCase().includes('contact')) {
            processedValue = value.replace(/[^0-9-()+ ]/g, '');
            if (!isValidPhilippineContact(processedValue)) {
                setValidationErrors(prev => ({ ...prev, [id]: 'Invalid contact number format.' }));
            } else {
                setValidationErrors(prev => ({ ...prev, [id]: null }));
            }
        }
        
        setFormData(prev => ({ ...prev, [id]: processedValue }));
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
            if (hasUnsavedChanges) {
                setUnsavedConfirmationOpen(true);
            } else {
                forceClose();
            }
        } else {
             onOpenChange(true);
        }
    };

    const forceClose = () => {
        onOpenChange(false);
        setUnsavedConfirmationOpen(false);
        setDuplicateConfirmationOpen(false);
        resetForm();
    };

    const handleBack = () => {
        if (step > 1) {
            setStep(step - 1);
        } else {
           if (hasUnsavedChanges) {
                setUnsavedConfirmationOpen(true);
            } else {
                resetForm();
            }
        }
    }

    const resetForm = () => {
        setStep(1);
        const emptyForm = {};
        setFormData(emptyForm);
        setInitialFormData(emptyForm);
        setValidationErrors({});
        if(!isEditMode) {
            setClientType(null);
        }
    }
    
    const checkForDuplicates = () => {
        if (!isEditMode && formData.studentNo && allClients) {
            const existingClient = allClients.find(c => c.studentNo === formData.studentNo);
            if (existingClient) {
                setDuplicateClientInfo({
                    name: `${existingClient.firstName} ${existingClient.lastName}`,
                    studentNo: existingClient.studentNo
                });
                setDuplicateConfirmationOpen(true);
                return true;
            }
        }
        return false;
    }

    const handleSave = (forceSave = false) => {
        if (hasValidationErrors) {
            toast({
                variant: 'destructive',
                title: 'Validation Error',
                description: 'Please fix the errors before saving.',
            });
            return;
        }

        if (!forceSave && checkForDuplicates()) {
            return;
        }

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
                clientData.status = 'active';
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
                clientData.status = 'active';
            }
        }

        if (isEditMode && client.id) {
            const clientDocRef = doc(firestore, 'clients', client.id);
            setDocumentNonBlocking(clientDocRef, clientData, { merge: true });
            toast({ title: 'Client Updated', description: 'The client information has been successfully updated.' });
        } else {
            const clientsCollection = collection(firestore, 'clients');
            addDocumentNonBlocking(clientsCollection, {
                ...clientData,
                status: 'active'
            });
            toast({ title: 'Client Added', description: 'The new client has been successfully added.' });
        }
    }

    const handleSaveAndClose = () => {
        if (hasValidationErrors) {
             toast({
                variant: 'destructive',
                title: 'Validation Error',
                description: 'Please fix the errors before saving.',
            });
            return;
        }
        if (checkForDuplicates()) return;
        handleSave();
        forceClose();
    }
    
    const handleSaveAndAddAnother = () => {
         if (hasValidationErrors) {
             toast({
                variant: 'destructive',
                title: 'Validation Error',
                description: 'Please fix the errors before saving.',
            });
            return;
        }
        if (checkForDuplicates()) return;
        handleSave();
        resetForm();
    }

    const proceedWithSaving = () => {
        setDuplicateConfirmationOpen(false);
        handleSave(true); // Force save
        forceClose();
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
                    className="p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-gradient-to-br from-teal-400 via-cyan-500 to-emerald-500 hover:text-white transition-all duration-300 group"
                    onClick={() => setClientType('student')}
                >
                    <GraduationCap className="h-10 w-10 mb-2 text-primary group-hover:text-white" />
                    <h3 className="font-semibold">Student</h3>
                    <p className="text-sm text-muted-foreground group-hover:text-white">Add a student client record.</p>
                </Card>
                <Card 
                    className="p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-gradient-to-br from-blue-400 via-indigo-500 to-purple-500 hover:text-white transition-all duration-300 group"
                    onClick={() => setClientType('other')}
                >
                    <UserSquare className="h-10 w-10 mb-2 text-primary group-hover:text-white" />
                    <h3 className="font-semibold">Other</h3>
                    <p className="text-sm text-muted-foreground group-hover:text-white">Add a teacher, staff, or visitor.</p>
                </Card>
            </div>
            <DialogFooter>
                 <Button type="button" variant="secondary" onClick={() => handleOpenChange(false)} className="hover:bg-red-700 hover:text-white">
                    Cancel
                </Button>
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
            <div className="py-4 max-h-[60vh] overflow-y-auto px-1">
                {step === 1 && renderStudentStep1()}
                {step === 2 && renderStudentStep2()}
                {step === 3 && renderAcademicStep()}
            </div>
            <DialogFooter className="pt-4">
                {step > 1 && <Button type="button" variant="secondary" onClick={() => setStep(step -1)}>Back</Button>}
                {step < 3 && <Button type="button" onClick={() => setStep(step + 1)} disabled={(step === 1 && !isStudentStep1Valid) || hasValidationErrors}>Next</Button>}
                {step === 3 && (
                    <>
                        {isEditMode ? (
                           <Button type="button" onClick={handleSaveAndClose} disabled={!isStudentStep3Valid || hasValidationErrors}>Save Changes</Button>
                        ) : (
                           <>
                                <Button type="button" variant="outline" onClick={handleSaveAndAddAnother} disabled={!isStudentStep3Valid || hasValidationErrors}>Save & Add Another</Button>
                                <Button type="button" onClick={handleSaveAndClose} disabled={!isStudentStep3Valid || hasValidationErrors}>Save & Close</Button>
                           </>
                        )}
                    </>
                )}
            </DialogFooter>
        </>
       )
    };

    const renderStudentStep1 = () => (
         <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input id="firstName" placeholder="Juan" required value={formData.firstName || ''} onChange={handleInputChange} />
            </div>
             <div className="space-y-2">
                <Label htmlFor="middleName">Middle Name (Optional)</Label>
                <Input id="middleName" placeholder="Dela" value={formData.middleName || ''} onChange={handleInputChange} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input id="lastName" placeholder="Cruz" required value={formData.lastName || ''} onChange={handleInputChange}/>
            </div>
             <div className="space-y-2">
                <Label htmlFor="studentNo">Control No.</Label>
                <Input id="studentNo" placeholder="2021-0001" required value={formData.studentNo || ''} onChange={handleInputChange}/>
            </div>
            <div className="space-y-2">
                <Label htmlFor="birthday">Birthday</Label>
                <Input id="birthday" type="date" required value={formData.birthday || ''} onChange={handleInputChange} max={today} />
            </div>
             <div className="space-y-2">
                <Label htmlFor="age">Age</Label>
                <Input id="age" value={formData.age || ''} className="bg-muted" readOnly />
            </div>
            <div className="space-y-2">
                <Label htmlFor="height">Height (cm)</Label>
                <Input id="height" type="number" placeholder="165" value={formData.height || ''} onChange={handleInputChange}/>
            </div>
             <div className="space-y-2">
                <Label htmlFor="weight">Weight (kg)</Label>
                <Input id="weight" type="number" placeholder="58" value={formData.weight || ''} onChange={handleInputChange}/>
            </div>
            <div className="space-y-2">
                <Label htmlFor="contactNumber">Contact No.</Label>
                <Input id="contactNumber" placeholder="e.g., 09123456789" value={formData.contactNumber || ''} onChange={handleInputChange}/>
                 {validationErrors.contactNumber && <p className="text-xs text-destructive">{validationErrors.contactNumber}</p>}
            </div>
        </div>
    );

    const renderStudentStep2 = () => (
         <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            <div className="space-y-2">
                <Label htmlFor="fatherName">Father's Name</Label>
                <Input id="fatherName" placeholder="e.g., Juan Doe Sr." value={formData.fatherName || ''} onChange={handleInputChange}/>
            </div>
             <div className="space-y-2">
                <Label htmlFor="fatherContact">Father's Contact</Label>
                <Input id="fatherContact" placeholder="09123456789" value={formData.fatherContact || ''} onChange={handleInputChange}/>
                 {validationErrors.fatherContact && <p className="text-xs text-destructive">{validationErrors.fatherContact}</p>}
            </div>
            <div className="space-y-2">
                <Label htmlFor="motherName">Mother's Name</Label>
                <Input id="motherName" placeholder="e.g., Maria Doe" value={formData.motherName || ''} onChange={handleInputChange}/>
            </div>
             <div className="space-y-2">
                <Label htmlFor="motherContact">Mother's Contact</Label>
                <Input id="motherContact" placeholder="09123456788" value={formData.motherContact || ''} onChange={handleInputChange}/>
                 {validationErrors.motherContact && <p className="text-xs text-destructive">{validationErrors.motherContact}</p>}
            </div>
             <div className="space-y-2">
                <Label htmlFor="guardianName">Guardian's Name</Label>
                <Input id="guardianName" placeholder="e.g., Jane Smith" value={formData.guardianName || ''} onChange={handleInputChange}/>
            </div>
             <div className="space-y-2">
                <Label htmlFor="guardianContact">Guardian's Contact</Label>
                <Input id="guardianContact" placeholder="09123456787" value={formData.guardianContact || ''} onChange={handleInputChange}/>
                 {validationErrors.guardianContact && <p className="text-xs text-destructive">{validationErrors.guardianContact}</p>}
            </div>
        </div>
    );

     const renderAcademicStep = () => (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            <div className="space-y-2">
                <Label htmlFor="schoolLevel">School Level</Label>
                <Select onValueChange={(value: SchoolLevel) => handleSelectChange('schoolLevel', value)} value={formData.schoolLevel}>
                    <SelectTrigger>
                        <SelectValue placeholder="Select school level" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Kinder">Kinder</SelectItem>
                        <SelectItem value="Elementary">Elementary</SelectItem>
                        <SelectItem value="Junior High">Junior High</SelectItem>
                        <SelectItem value="Senior High">Senior High</SelectItem>
                        <SelectItem value="College">College</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            {formData.schoolLevel && (
                <div className="space-y-2">
                    <Label htmlFor="gradeLevel">
                        {formData.schoolLevel === 'College' ? 'Year Level' : 'Grade Level'}
                    </Label>
                    <Select onValueChange={(value) => handleSelectChange('gradeLevel', value)} value={formData.gradeLevel}>
                        <SelectTrigger>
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
                <div className="space-y-2">
                    <Label htmlFor="strand">Strand</Label>
                    <Select onValueChange={(value) => handleSelectChange('strand', value)} value={formData.strand}>
                        <SelectTrigger>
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
                <div className="space-y-2">
                    <Label htmlFor="course">Course</Label>
                    <Input id="course" placeholder="e.g., BS in Computer Science" value={formData.course || ''} onChange={handleInputChange}/>
                </div>
            )}
            <div className="space-y-2">
                <Label htmlFor="section">Section</Label>
                <Input id="section" placeholder="e.g., A, B, C" value={formData.section || ''} onChange={handleInputChange}/>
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
                <div className="py-4 max-h-[60vh] overflow-y-auto px-1">
                    {step === 1 && renderOtherStep1()}
                    {step === 2 && renderOtherStep2()}
                </div>
                <DialogFooter className="pt-4">
                    {step > 1 && <Button type="button" variant="secondary" onClick={() => setStep(step - 1)}>Back</Button>}
                    {step < 2 && <Button type="button" onClick={() => setStep(step + 1)} disabled={!isOtherStep1Valid || hasValidationErrors}>Next</Button>}
                    {step === 2 && (
                         <>
                            {isEditMode ? (
                               <Button type="button" onClick={handleSaveAndClose} disabled={hasValidationErrors}>Save Changes</Button>
                            ) : (
                               <>
                                    <Button type="button" variant="outline" onClick={handleSaveAndAddAnother} disabled={hasValidationErrors}>Save & Add Another</Button>
                                    <Button type="button" onClick={handleSaveAndClose} disabled={hasValidationErrors}>Save & Close</Button>
                               </>
                            )}
                        </>
                    )}
                </DialogFooter>
            </>
        );
    };

    const renderOtherStep1 = () => (
         <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            <h4 className="font-semibold col-span-1 md:col-span-2">Personal Information</h4>
            <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input id="firstName" placeholder="John" required value={formData.firstName || ''} onChange={handleInputChange} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="middleName">Middle Name (Optional)</Label>
                <Input id="middleName" placeholder="Smith" value={formData.middleName || ''} onChange={handleInputChange} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input id="lastName" placeholder="Doe" required value={formData.lastName || ''} onChange={handleInputChange}/>
            </div>
            <div className="space-y-2">
                <Label htmlFor="birthday">Birthday</Label>
                <Input id="birthday" type="date" required value={formData.birthday || ''} onChange={handleInputChange} max={today} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="age">Age</Label>
                <Input id="age" value={formData.age || ''} className="bg-muted" readOnly />
            </div>
            <div className="space-y-2">
                <Label htmlFor="height">Height (cm)</Label>
                <Input id="height" type="number" placeholder="165" value={formData.height || ''} onChange={handleInputChange}/>
            </div>
            <div className="space-y-2">
                <Label htmlFor="weight">Weight (kg)</Label>
                <Input id="weight" type="number" placeholder="58" value={formData.weight || ''} onChange={handleInputChange}/>
            </div>
            <div className="space-y-2">
                <Label htmlFor="contactNumber">Contact No.</Label>
                <Input id="contactNumber" placeholder="09123456789" value={formData.contactNumber || ''} onChange={handleInputChange}/>
                {validationErrors.contactNumber && <p className="text-xs text-destructive">{validationErrors.contactNumber}</p>}
            </div>
            <div className="space-y-2">
                <Label htmlFor="subCategory">Sub-Category</Label>
                <Select onValueChange={(value) => handleSelectChange('subCategory', value)} value={formData.subCategory}>
                    <SelectTrigger>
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
         <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            <h4 className="font-semibold col-span-1 md:col-span-2">Contact Person (Optional)</h4>
            <div className="space-y-2">
                <Label htmlFor="contactPerson1Name">1. Full Name</Label>
                <Input id="contactPerson1Name" placeholder="e.g., Jane Doe" value={formData.contactPerson1Name || ''} onChange={handleInputChange} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="contactPerson1Number">Contact No.</Label>
                <Input id="contactPerson1Number" placeholder="09127654321" value={formData.contactPerson1Number || ''} onChange={handleInputChange}/>
                {validationErrors.contactPerson1Number && <p className="text-xs text-destructive">{validationErrors.contactPerson1Number}</p>}
            </div>
            <div className="space-y-2">
                <Label htmlFor="contactPerson2Name">2. Full Name</Label>
                <Input id="contactPerson2Name" placeholder="e.g., John Smith" value={formData.contactPerson2Name || ''} onChange={handleInputChange} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="contactPerson2Number">Contact No.</Label>
                <Input id="contactPerson2Number" placeholder="09121234567" value={formData.contactPerson2Number || ''} onChange={handleInputChange}/>
                {validationErrors.contactPerson2Number && <p className="text-xs text-destructive">{validationErrors.contactPerson2Number}</p>}
            </div>
        </div>
    );

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-3xl" onEscapeKeyDown={(e) => {
            if (hasUnsavedChanges) {
                e.preventDefault();
                setUnsavedConfirmationOpen(true);
            }
        }}>
          {!clientType && !isEditMode ? renderInitialSelection() :
          clientType === 'student' ? renderStudentForm() :
          renderOtherForm()
          }
        </DialogContent>
      </Dialog>
      <UnsavedChangesDialog 
        open={isUnsavedConfirmationOpen}
        onOpenChange={setUnsavedConfirmationOpen}
        onConfirm={forceClose}
      />
      <DuplicateClientDialog
        open={isDuplicateConfirmationOpen}
        onOpenChange={setDuplicateConfirmationOpen}
        onConfirm={proceedWithSaving}
        clientInfo={duplicateClientInfo}
      />
    </>
  );
}
