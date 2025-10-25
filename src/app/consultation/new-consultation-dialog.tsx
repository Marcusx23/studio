'use client';
import { useState, useEffect, useMemo } from 'react';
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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Check, ChevronsUpDown, PlusCircle, X, CalendarIcon } from 'lucide-react';
import { addDocumentNonBlocking, useCollection, useFirestore, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { analyzeSymptoms } from '@/ai/flows/symptom-analyzer-flow';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";

export function NewConsultationDialog({ open, onOpenChange }) {
  const firestore = useFirestore();
  const { toast } = useToast();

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
  
  const clientsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'clients') : null, [firestore]);
  const { data: clients, isLoading: clientsLoading } = useCollection(clientsQuery);
  
  const inventoryQuery = useMemoFirebase(() => firestore ? collection(firestore, 'inventory') : null, [firestore]);
  const { data: inventory, isLoading: inventoryLoading } = useCollection(inventoryQuery);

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
    if (symptoms.length > 0) {
      const analyze = async () => {
        setIsAnalyzing(true);
        try {
          const result = await analyzeSymptoms({ symptoms: symptoms.join(', ') });
          setDiagnosis(result.predicted_condition);
        } catch (e) {
          console.error("Symptom analysis failed", e);
          setDiagnosis('Could not predict condition.');
        }
        setIsAnalyzing(false);
      };
      analyze();
    } else {
      setDiagnosis('');
    }
  }, [symptoms]);
  
  const resetForm = () => {
    setSelectedClient(null);
    setSymptoms([]);
    setCurrentSymptom('');
    setDiagnosis('');
    setMedicine('');
    setQuantity('');
    setReferredToHospital('No');
    setRemarks('');
    setDateTime(new Date());
  };

  const handleSave = async () => {
    if (!firestore || !selectedClient || !diagnosis) {
        toast({
            variant: 'destructive',
            title: 'Missing Information',
            description: 'Please select a client and ensure a diagnosis is present.',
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

    const consultationData = {
        clientId: selectedClient.id,
        clientType: selectedClient.category,
        clientName: `${selectedClient.firstName} ${selectedClient.lastName}`,
        clientDetails: selectedClient.academics ? {
            schoolLevel: selectedClient.academics.schoolLevel,
            gradeLevel: selectedClient.academics.gradeLevel,
            section: selectedClient.academics.section
        } : { subCategory: selectedClient.subCategory },
        dateTime: dateTime ? serverTimestamp() : null,
        symptoms,
        diagnosis,
        medicineGiven: selectedMedicine ? {
            id: selectedMedicine.id,
            name: selectedMedicine.medicineName,
            quantity: parseInt(quantity),
        } : null,
        referredToHospital: referredToHospital === 'Yes',
        remarks,
        createdBy: "Admin User", // Placeholder
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
    };

    // 1. Create consultation record
    addDocumentNonBlocking(collection(firestore, 'consultations'), consultationData);

    // 2. Update client's lastVisit
    const clientDocRef = doc(firestore, 'clients', selectedClient.id);
    updateDocumentNonBlocking(clientDocRef, { lastVisit: new Date().toISOString() });

    // 3. Update inventory if medicine was given
    if (selectedMedicine) {
        const dispensedQuantity = parseInt(quantity);
        const newStock = selectedMedicine.stock - dispensedQuantity;
        const medicineDocRef = doc(firestore, 'inventory', selectedMedicine.id);
        updateDocumentNonBlocking(medicineDocRef, { stock: newStock });

        // 4. Add to stock history
        addDocumentNonBlocking(collection(firestore, 'stock_history'), {
            medicineId: selectedMedicine.id,
            medicineName: selectedMedicine.medicineName,
            quantityChange: `-${dispensedQuantity}`,
            newTotalStock: newStock,
            user: "Admin User", // Placeholder
            date: serverTimestamp(),
            type: 'dispensed'
        });
    }

    toast({
        title: 'Consultation Saved',
        description: `Consultation for ${selectedClient.firstName} has been recorded.`,
    });
    
    resetForm();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
        if (!isOpen) resetForm();
        onOpenChange(isOpen);
    }}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>New Client Consultation</DialogTitle>
          <DialogDescription>Record a new medical consultation for a client.</DialogDescription>
        </DialogHeader>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
            {/* Left Column */}
            <div className="space-y-4">
                <h4 className="font-semibold text-lg">Client Information</h4>
                
                <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            variant="outline"
                            role="combobox"
                            className="w-full justify-between"
                            disabled={clientsLoading}
                        >
                            {selectedClient ? `${selectedClient.firstName} ${selectedClient.lastName}` : "Select client..."}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                        <Command>
                            <CommandInput placeholder="Search client..." />
                            <CommandList>
                                <CommandEmpty>No client found.</CommandEmpty>
                                <CommandGroup>
                                    {clients?.map((client) => (
                                    <CommandItem
                                        key={client.id}
                                        value={`${client.firstName} ${client.lastName}`}
                                        onSelect={() => {
                                            setSelectedClient(client);
                                        }}
                                    >
                                        <Check className={cn("mr-2 h-4 w-4", selectedClient?.id === client.id ? "opacity-100" : "opacity-0")} />
                                        {client.firstName} {client.lastName}
                                    </CommandItem>
                                    ))}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </PopoverContent>
                </Popover>

                {selectedClient && (
                    <div className="p-4 border rounded-md space-y-2 bg-muted/50">
                        <div className="text-sm"><span className="font-semibold">LRN/ID:</span> {selectedClient.studentNo || 'N/A'}</div>
                        <div className="text-sm"><span className="font-semibold">Details:</span> {selectedClient.academics?.gradeLevel || selectedClient.subCategory || 'N/A'}</div>
                        <div className="text-sm"><span className="font-semibold">Last Visit:</span> {selectedClient.lastVisit ? new Date(selectedClient.lastVisit).toLocaleDateString() : 'N/A'}</div>
                    </div>
                )}

                <h4 className="font-semibold text-lg pt-4">Symptoms & Diagnosis</h4>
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
                    <Input readOnly value={isAnalyzing ? 'Analyzing...' : diagnosis} className="bg-muted" />
                 </div>
            </div>

            {/* Right Column */}
            <div className="space-y-4">
                <h4 className="font-semibold text-lg">Medicine & Treatment</h4>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="medicine">Medicine Given</Label>
                        <Select onValueChange={setMedicine} value={medicine} disabled={inventoryLoading}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select medicine" />
                            </SelectTrigger>
                            <SelectContent>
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
                        <Input id="quantity" type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="e.g., 2" />
                    </div>
                </div>

                <h4 className="font-semibold text-lg pt-4">Consultation Details</h4>
                <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-2">
                        <Label htmlFor="datetime">Date & Time</Label>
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
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="remarks">Remarks (Doctor’s Notes)</Label>
                    <Textarea id="remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Dosage, instructions, or follow-up notes" />
                </div>
            </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="button" onClick={handleSave}>Save Consultation</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
