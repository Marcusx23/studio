'use client';
import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PlusCircle, X, CalendarIcon, Search, User } from 'lucide-react';
import { addDocumentNonBlocking, useCollection, useFirestore, useMemoFirebase, updateDocumentNonBlocking, setDocumentNonBlocking, useUserProfile, useUser } from '@/firebase';
import { collection, doc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { analyzeSymptoms } from '@/ai/flows/symptom-analyzer-flow';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { UnsavedChangesDialog } from './unsaved-changes-dialog';
import { Switch } from '@/components/ui/switch';

export function NewConsultationDialog({ open, onOpenChange, consultation }) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const { userProfile } = useUserProfile();
  const { user } = useUser();

  const isEditMode = !!consultation?.id;

  const [selectedClient, setSelectedClient] = useState(null);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [currentSymptom, setCurrentSymptom] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [medicine, setMedicine] = useState('');
  const [quantity, setQuantity] = useState('');
  const [remarks, setRemarks] = useState('');
  const [referredToHospital, setReferredToHospital] = useState('No');
  const [dateTime, setDateTime] = useState<Date | undefined>(new Date());
  const [clientSearch, setClientSearch] = useState('');
  const [isClientSearchOpen, setClientSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  
  const [initialState, setInitialState] = useState({});
  const [isConfirmationOpen, setConfirmationOpen] = useState(false);
  const [isForRecommendation, setIsForRecommendation] = useState(false);

  const clientsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'clients') : null, [firestore]);
  const { data: clients, isLoading: clientsLoading } = useCollection(clientsQuery);

  const filteredClients = useMemo(() => {
    if (!clients) return [];
    if (!clientSearch && !selectedClient) return clients.slice(0, 10);
    return clients.filter(c => 
        `${c.firstName} ${c.lastName}`.toLowerCase().includes(clientSearch.toLowerCase()) ||
        c.studentNo?.includes(clientSearch)
    ).slice(0, 10);
  }, [clients, clientSearch, selectedClient]);
  
  const inventoryQuery = useMemoFirebase(() => (firestore && user ? collection(firestore, 'inventory') : null), [firestore, user]);
  const { data: inventory, isLoading: inventoryLoading } = useCollection(inventoryQuery);
  
  const getFormState = () => ({
    selectedClient,
    symptoms,
    diagnosis,
    medicine,
    quantity,
    remarks,
    referredToHospital,
    dateTime: dateTime ? dateTime.toISOString() : undefined,
    clientSearch,
    isForRecommendation,
  });

  useEffect(() => {
    if (open) {
        if (consultation && clients) {
            const clientData = clients.find(c => c.id === (consultation.clientId || consultation.id));
            const initialClient = clientData || null;
            const initialSymptoms = consultation.symptoms || [];
            const initialDiagnosis = consultation.diagnosis || '';
            const initialMedicine = consultation.medicineGiven?.id || '';
            const initialQuantity = consultation.medicineGiven?.quantity?.toString() || '';
            const initialReferred = consultation.referredToHospital ? 'Yes' : 'No';
            const initialRemarks = consultation.remarks || consultation.reason || '';
            let initialDateTime;
             if (consultation.appointmentDate instanceof Timestamp) {
                initialDateTime = consultation.appointmentDate.toDate();
            } else if (typeof consultation.appointmentDate === 'string') {
                initialDateTime = new Date(consultation.appointmentDate);
            } else if (consultation.dateTime instanceof Timestamp) {
                initialDateTime = consultation.dateTime.toDate();
            } else if (typeof consultation.dateTime === 'string') {
                initialDateTime = new Date(consultation.dateTime);
            } else {
                initialDateTime = new Date();
            }

            const clientName = clientData ? `${clientData.firstName} ${clientData.lastName}` : (consultation.clientName || '');
            
            setSelectedClient(initialClient);
            setClientSearch(clientName);
            setSymptoms(initialSymptoms);
            setDiagnosis(initialDiagnosis);
            setMedicine(initialMedicine);
            setQuantity(initialQuantity);
            setReferredToHospital(initialReferred);
            setRemarks(initialRemarks);
            setDateTime(initialDateTime);
            setIsForRecommendation(!!consultation.appointmentDate); // This indicates it came from an appointment

            setInitialState({
                selectedClient: initialClient,
                symptoms: initialSymptoms,
                diagnosis: initialDiagnosis,
                medicine: initialMedicine,
                quantity: initialQuantity,
                remarks: initialRemarks,
                referredToHospital: initialReferred,
                dateTime: initialDateTime ? initialDateTime.toISOString() : undefined,
                clientSearch: clientName,
                isForRecommendation: !!consultation.appointmentDate
            });
        } else {
            resetForm(true);
        }
    }
}, [consultation, open, clients]);

  const hasUnsavedChanges = JSON.stringify(getFormState()) !== JSON.stringify(initialState);

  const handleAddSymptom = () => {
    if (currentSymptom.trim() && !symptoms.includes(currentSymptom.trim())) {
      setSymptoms([...symptoms, currentSymptom.trim()]);
      setCurrentSymptom('');
    }
  };

  const handleRemoveSymptom = (symptomToRemove: string) => {
    setSymptoms(symptoms.filter(s => s !== symptomToRemove));
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setClientSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (symptoms.length > 0) {
      const analyze = async () => {
        setIsAnalyzing(true);
        try {
          const result = await analyzeSymptoms({ symptoms: symptoms.join(', ') });
          if(result.possible_conditions.length > 0) {
            setDiagnosis(result.possible_conditions[0].condition);
          } else {
            setDiagnosis('Could not determine condition.');
          }
        } catch (e) {
          console.error("Symptom analysis failed", e);
          setDiagnosis('Could not predict condition.');
        }
        setIsAnalyzing(false);
      };
      // Only run analysis if it's not edit mode or if symptoms have changed from initial state
      if (!isEditMode || JSON.stringify(symptoms) !== JSON.stringify(initialState.symptoms)) {
          analyze();
      }
    } else if (!isEditMode) {
      setDiagnosis('');
    }
  }, [symptoms, isEditMode, initialState.symptoms]);
  
  const resetForm = (setInitial = false) => {
    setSelectedClient(null);
    setSymptoms([]);
    setCurrentSymptom('');
    setDiagnosis('');
    setMedicine('');
    setQuantity('');
    setReferredToHospital('No');
    setRemarks('');
    setDateTime(new Date());
    setClientSearch('');
    setClientSearchOpen(false);
    setIsForRecommendation(false);

    if(setInitial){
        setInitialState({
            selectedClient: null,
            symptoms: [],
            diagnosis: '',
            medicine: '',
            quantity: '',
            remarks: '',
            referredToHospital: 'No',
            dateTime: new Date().toISOString(),
            clientSearch: '',
            isForRecommendation: false,
        });
    }
  };

  const forceClose = () => {
    onOpenChange(false);
    setConfirmationOpen(false);
    resetForm();
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      if (hasUnsavedChanges) {
        setConfirmationOpen(true);
      } else {
        forceClose();
      }
    } else {
      onOpenChange(true);
    }
  };

  const handleSave = async (draft = false) => {
    if (!selectedClient || !diagnosis) {
        toast({
            variant: 'destructive',
            title: 'Missing Information',
            description: 'Please select a client and ensure a diagnosis is present.',
        });
        return;
    }

    if (diagnosis === 'Could not determine condition.' || diagnosis === 'Could not predict condition.') {
        toast({
            variant: 'destructive',
            title: 'Invalid Diagnosis',
            description: 'Cannot save consultation with an invalid diagnosis. Please check the symptoms.',
        });
        return;
    }

    const selectedMedicine = inventory?.find(item => item.id === medicine);
    if(medicine && (!selectedMedicine || parseInt(quantity) > selectedMedicine.stock)) {
         toast({
            variant: 'destructive',
            title: 'Invalid Medicine Quantity',
            description: 'Selected medicine is out of stock or quantity is too high.',
        });
        return;
    }

    const consultationData: any = {
        clientId: selectedClient.id,
        clientType: selectedClient.category,
        clientName: `${selectedClient.firstName} ${selectedClient.lastName}`,
        clientDetails: selectedClient.academics ? {
            schoolLevel: selectedClient.academics.schoolLevel,
            gradeLevel: selectedClient.academics.gradeLevel,
            section: selectedClient.academics.section
        } : { subCategory: selectedClient.subCategory },
        dateTime: dateTime,
        symptoms,
        diagnosis,
        medicineGiven: selectedMedicine ? {
            id: selectedMedicine.id,
            name: selectedMedicine.medicineName,
            quantity: parseInt(quantity),
        } : null,
        referredToHospital: referredToHospital === 'Yes',
        remarks,
        createdBy: userProfile?.name || 'Unknown User',
        updatedAt: serverTimestamp()
    };

    if (userProfile?.role === 'Doctor' || userProfile?.role === 'Admin' || userProfile?.role === 'Nurse') {
        consultationData.status = draft ? 'draft' : 'approved';
    }


    if (isEditMode) {
        const consultationDocRef = doc(firestore, 'consultations', consultation.id);
        setDocumentNonBlocking(consultationDocRef, consultationData, { merge: true });
        toast({
            title: 'Consultation Updated',
            description: `Consultation for ${selectedClient.firstName} has been updated.`,
        });

    } else {
        // 1. Create consultation record
        addDocumentNonBlocking(collection(firestore, 'consultations'), { ...consultationData, createdAt: serverTimestamp() });

        // 2. Update client's lastVisit
        if (consultationData.status === 'approved') {
            const clientDocRef = doc(firestore, 'clients', selectedClient.id);
            updateDocumentNonBlocking(clientDocRef, { lastVisit: new Date().toISOString() });
        }
        
        toast({
            title: 'Consultation Saved',
            description: `Consultation for ${selectedClient.firstName} has been recorded.`,
        });
    }

    // 3. Update inventory if medicine was given (and approved)
    if (selectedMedicine && consultationData.status === 'approved') {
        const dispensedQuantity = parseInt(quantity) || 0;
        const originalQuantity = isEditMode ? (consultation.medicineGiven?.id === selectedMedicine.id ? consultation.medicineGiven.quantity : 0) : 0;
        const quantityChange = dispensedQuantity - originalQuantity;
        
        if (quantityChange !== 0) {
            const newStock = selectedMedicine.stock - quantityChange;
            const medicineDocRef = doc(firestore, 'inventory', selectedMedicine.id);
            updateDocumentNonBlocking(medicineDocRef, { stock: newStock });

            // 4. Add to stock history
            addDocumentNonBlocking(collection(firestore, 'stock_history'), {
                medicineId: selectedMedicine.id,
                medicineName: selectedMedicine.medicineName,
                quantityChange: quantityChange > 0 ? `-${quantityChange}` : `+${Math.abs(quantityChange)}`,
                newTotalStock: newStock,
                user: userProfile?.name || 'Unknown User',
                date: serverTimestamp(),
                type: isEditMode ? 'adjustment' : 'dispensed'
            });
        }
    }
    
    // 4. Mark appointment as completed if it came from an appointment OR create a new one for recommendation
    if (isForRecommendation && consultationData.status !== 'draft') {
        if (isEditMode && consultation?.appointmentDate) {
            // It's an existing appointment being fulfilled by this consultation
            const appointmentDocRef = doc(firestore, 'appointments', consultation.id);
            updateDocumentNonBlocking(appointmentDocRef, { status: 'completed' });
        } else if (!isEditMode) {
            // It's a new consultation that should also be an appointment for recommendation
            addDocumentNonBlocking(collection(firestore, 'appointments'), {
                clientId: selectedClient.id,
                clientName: `${selectedClient.firstName} ${selectedClient.lastName}`,
                appointmentDate: dateTime,
                reason: remarks || `Consultation for ${diagnosis}`,
                status: 'scheduled', 
                createdBy: userProfile?.name || 'Unknown User',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                recommendation: '' // Add to recommendation table
            });
        }
    }

    forceClose();
  };

  const canSaveAsDraft = userProfile?.role === 'Doctor' || userProfile?.role === 'Admin' || userProfile?.role === 'Nurse';
  const isSaveDisabled = !selectedClient;

  return (
    <>
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-3xl" onEscapeKeyDown={(e) => {
        if (hasUnsavedChanges) {
          e.preventDefault();
          setConfirmationOpen(true);
        }
      }}>
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit Client Consultation' : 'New Client Consultation'}</DialogTitle>
          <DialogDescription>
            {isEditMode ? `Editing consultation for ${consultation.clientName}` : 'Record a new medical consultation for a client.'}
          </DialogDescription>
        </DialogHeader>
        
        <div className="max-h-[60vh] overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4 pr-4">
            {/* Left Column */}
            <div className="space-y-4">
                <h4 className="font-semibold text-lg">Client Information</h4>
                
                <div className="relative" ref={searchRef}>
                    <Label htmlFor="client-search">Client Name</Label>
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            id="client-search"
                            placeholder="Search by name or ID..."
                            value={clientSearch || ''}
                            onChange={(e) => {
                                setClientSearch(e.target.value);
                                if (!consultation?.id) setSelectedClient(null);
                            }}
                            onFocus={() => setClientSearchOpen(true)}
                            className="pl-8"
                            disabled={clientsLoading || !!consultation?.id}
                        />
                    </div>
                    {isClientSearchOpen && !consultation?.id && (
                        <div className="absolute z-10 w-full mt-1 bg-background border rounded-md shadow-lg">
                            <div className="h-auto max-h-48 overflow-y-auto">
                                <div className="p-2">
                                {clientsLoading && <p className="p-2 text-sm text-muted-foreground">Loading...</p>}
                                {!clientsLoading && filteredClients.length === 0 && <p className="p-2 text-sm text-muted-foreground">No clients found.</p>}
                                {filteredClients.map(client => (
                                    <div
                                        key={client.id}
                                        className="p-2 hover:bg-accent rounded-md cursor-pointer text-sm"
                                        onClick={() => {
                                            setSelectedClient(client);
                                            setClientSearch(`${client.firstName} ${client.lastName}`);
                                            setClientSearchOpen(false);
                                        }}
                                    >
                                        <p className="font-medium">{client.firstName} ${client.lastName}</p>
                                        <p className="text-xs text-muted-foreground">{client.studentNo || client.subCategory}</p>
                                    </div>
                                ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>


                {selectedClient && (
                    <div className="p-4 border rounded-md space-y-2 bg-muted/50">
                        <div className="text-sm"><span className="font-semibold">LRN/ID:</span> {selectedClient.studentNo || 'N/A'}</div>
                        <div className="text-sm"><span className="font-semibold">Details:</span> {selectedClient.academics?.gradeLevel || selectedClient.subCategory || 'N/A'}</div>
                        <div className="text-sm"><span className="font-semibold">Last Visit:</span> {selectedClient.lastVisit ? new Date(selectedClient.lastVisit).toLocaleDateString() : 'N/A'}</div>
                    </div>
                )}

                <h4 className="font-semibold text-lg pt-4">Symptoms &amp; Diagnosis</h4>
                 <div className="space-y-2">
                    <Label htmlFor="symptom">Enter a symptom</Label>
                    <div className="flex items-center gap-2">
                      <Input id="symptom" value={currentSymptom} onChange={(e) => setCurrentSymptom(e.target.value)} placeholder="e.g., Headache" />
                      <Button type="button" size="sm" onClick={handleAddSymptom}><PlusCircle className="h-4 w-4 mr-1"/> Add</Button>
                    </div>
                 </div>
                 <div className="flex flex-wrap gap-2">
                    {symptoms.map(symptom => (
                        <Badge key={symptom} variant="secondary" className="flex items-center gap-1">
                            {symptom}
                            <button onClick={() => handleRemoveSymptom(symptom)} className="rounded-full hover:bg-muted-foreground/20">
                                <X className="h-3 w-3" />
                            </button>
                        </Badge>
                    ))}
                 </div>
                 <div>
                    <Label>Diagnosis (AI-Suggested)</Label>
                    <Input value={isAnalyzing ? 'Analyzing...' : diagnosis} onChange={(e) => setDiagnosis(e.target.value)} className={isAnalyzing ? "bg-muted" : ""} />
                 </div>
            </div>

            {/* Right Column */}
            <div className="space-y-4">
                <h4 className="font-semibold text-lg">Medicine &amp; Treatment</h4>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="medicine">Medicine Given</Label>
                        <Select onValueChange={setMedicine} value={medicine} disabled={inventoryLoading}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select medicine" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">None</SelectItem>
                                {inventory?.map(item => (
                                    <SelectItem key={item.id} value={item.id} disabled={item.stock === 0}>
                                        {item.medicineName} ({item.stock} left)
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="quantity">Quantity</Label>
                        <Input id="quantity" type="number" min="0" value={quantity} onChange={(e) => {
                            const val = e.target.value;
                            if (/^\d*$/.test(val)) {
                                setQuantity(val);
                            }
                        }} placeholder="e.g., 2" />
                    </div>
                </div>

                <h4 className="font-semibold text-lg pt-4">Consultation Details</h4>
                 <div className="space-y-4">
                     <div className="space-y-2">
                        <Label>Attending Doctor/Admin</Label>
                        <div className="flex h-10 w-full items-center rounded-md border border-input bg-muted px-3 py-2 text-sm">
                           <User className="h-4 w-4 mr-2 text-muted-foreground" />
                           {userProfile?.name || 'Loading...'}
                        </div>
                     </div>
                     <div className="space-y-2">
                        <Label htmlFor="datetime">Date &amp; Time</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full justify-start text-left font-normal",
                                !dateTime && "text-muted-foreground"
                              )}
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {dateTime ? format(dateTime, "PPP p") : <span>Pick a date and time</span>}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0">
                            <Calendar
                              mode="single"
                              selected={dateTime}
                              onSelect={setDateTime}
                              initialFocus
                            />
                            <div className="p-3 border-t border-border">
                              <div className="flex items-center gap-2">
                                <Input
                                  type="time"
                                  step="60"
                                  value={dateTime ? format(dateTime, "HH:mm") : ""}
                                  onChange={(e) => {
                                    const time = e.target.value;
                                    const [hours, minutes] = time.split(':').map(Number);
                                    const newDate = dateTime ? new Date(dateTime) : new Date();
                                    newDate.setHours(hours, minutes);
                                    setDateTime(newDate);
                                  }}
                                  className="w-full"
                                />
                              </div>
                            </div>
                          </PopoverContent>
                        </Popover>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="referral">Referred to hospital?</Label>
                         <Select onValueChange={setReferredToHospital} value={referredToHospital}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="No">No</SelectItem>
                                <SelectItem value="Yes">Yes</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="flex items-center space-x-2">
                        <Switch id="for-recommendation" checked={isForRecommendation} onCheckedChange={setIsForRecommendation} disabled={!!consultation?.appointmentDate && isEditMode}/>
                        <Label htmlFor="for-recommendation">For Recommendation</Label>
                    </div>
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="remarks">Remarks (Doctor’s Notes)</Label>
                    <Textarea id="remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Dosage, instructions, or follow-up notes" />
                </div>
            </div>
        </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => handleOpenChange(false)} className="hover:bg-red-700 hover:text-white">Cancel</Button>
           {canSaveAsDraft && <Button type="button" variant="outline" onClick={() => handleSave(true)} disabled={isSaveDisabled}>Save as Draft</Button>}
           <Button type="button" onClick={() => handleSave(false)} disabled={isSaveDisabled}>{isEditMode ? "Save Changes" : "Save & Approve"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <UnsavedChangesDialog
        open={isConfirmationOpen}
        onOpenChange={setConfirmationOpen}
        onConfirm={forceClose}
    />
    </>
  );
}
