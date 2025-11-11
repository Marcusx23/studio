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
import { CalendarIcon, Search } from 'lucide-react';
import { addDocumentNonBlocking, useCollection, useFirestore, useMemoFirebase, useUserProfile, setDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export function NewAppointmentDialog({ open, onOpenChange, client }) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const { userProfile } = useUserProfile();
  const isEditMode = !!client?.id;

  const [selectedClient, setSelectedClient] = useState(null);
  const [appointmentDate, setAppointmentDate] = useState<Date | undefined>(new Date());
  const [reason, setReason] = useState('');
  const [clientSearch, setClientSearch] = useState('');
  const [isClientSearchOpen, setClientSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  
  const clientsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'clients') : null, [firestore]);
  const { data: clients, isLoading: clientsLoading } = useCollection(clientsQuery);

  useEffect(() => {
    if (open) {
      if (client) {
         if(isEditMode) { // Rescheduling an existing appointment
            const fullClientData = clients?.find(c => c.id === client.clientId);
            setSelectedClient(fullClientData);
            setClientSearch(client.clientName);
            setReason(client.reason);
            setAppointmentDate(client.appointmentDate?.toDate());
         } else { // New appointment from follow-up
            const fullClientData = clients?.find(c => c.id === client.clientId);
            setSelectedClient(fullClientData);
            setClientSearch(client.clientName);
            setReason(`Follow-up for ${client.diagnosis}`);
            setAppointmentDate(new Date());
         }
      } else {
        resetForm();
      }
    }
  }, [client, open, clients, isEditMode]);

  const filteredClients = useMemo(() => {
    if (!clients) return [];
    if (!clientSearch) return clients.slice(0, 10);
    return clients.filter(c => 
        `${c.firstName} ${c.lastName}`.toLowerCase().includes(clientSearch.toLowerCase()) ||
        c.studentNo?.includes(clientSearch)
    ).slice(0, 10);
  }, [clients, clientSearch]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setClientSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const resetForm = () => {
    setSelectedClient(null);
    setAppointmentDate(new Date());
    setReason('');
    setClientSearch('');
    setClientSearchOpen(false);
  };

  const handleSave = async () => {
    if (!selectedClient || !appointmentDate || !reason) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please select a client, date, and provide a reason.',
      });
      return;
    }

    const appointmentData = {
      clientId: selectedClient.id,
      clientName: `${selectedClient.firstName} ${selectedClient.lastName}`,
      appointmentDate,
      reason,
      status: 'scheduled',
      createdBy: userProfile?.name || 'Unknown User',
    };

    if (isEditMode) {
      const appointmentDocRef = doc(firestore, 'appointments', client.id);
      setDocumentNonBlocking(appointmentDocRef, { ...appointmentData, updatedAt: new Date() }, { merge: true });
      toast({
        title: 'Appointment Rescheduled',
        description: `An appointment for ${selectedClient.firstName} has been rescheduled.`,
      });
    } else {
      addDocumentNonBlocking(collection(firestore, 'appointments'), {
        ...appointmentData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      toast({
        title: 'Appointment Scheduled',
        description: `An appointment for ${selectedClient.firstName} has been scheduled.`,
      });
    }
    
    onOpenChange(false);
    resetForm();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Reschedule Appointment' : 'New Appointment'}</DialogTitle>
          <DialogDescription>{isEditMode ? 'Change the date or reason for this appointment.' : 'Schedule a new appointment for a client.'}</DialogDescription>
        </DialogHeader>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
          <div className="space-y-4">
            <div className="relative" ref={searchRef}>
              <Label htmlFor="client-search">Client</Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="client-search"
                  placeholder="Search by name or ID..."
                  value={clientSearch}
                  onChange={(e) => {
                    setClientSearch(e.target.value);
                    setSelectedClient(null);
                  }}
                  onFocus={() => setClientSearchOpen(true)}
                  className="pl-8"
                  disabled={clientsLoading || !!client}
                />
              </div>
              {isClientSearchOpen && !client && (
                <div className="absolute z-10 w-full mt-1 bg-background border rounded-md shadow-lg">
                  <div className="h-auto max-h-48 overflow-y-auto p-2">
                    {clientsLoading && <p className="p-2 text-sm text-muted-foreground">Loading...</p>}
                    {!clientsLoading && filteredClients.length === 0 && <p className="p-2 text-sm text-muted-foreground">No clients found.</p>}
                    {filteredClients.map(c => (
                      <div
                        key={c.id}
                        className="p-2 hover:bg-accent rounded-md cursor-pointer text-sm"
                        onClick={() => {
                          setSelectedClient(c);
                          setClientSearch(`${c.firstName} ${c.lastName}`);
                          setClientSearchOpen(false);
                        }}
                      >
                        <p className="font-medium">{c.firstName} {c.lastName}</p>
                        <p className="text-xs text-muted-foreground">{c.studentNo || c.subCategory}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="appointmentDate">Date & Time</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !appointmentDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {appointmentDate ? format(appointmentDate, "PPP p") : <span>Pick a date and time</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={appointmentDate}
                    onSelect={setAppointmentDate}
                    initialFocus
                  />
                  <div className="p-3 border-t border-border">
                    <div className="flex items-center gap-2">
                      <Input
                        type="time"
                        step="60"
                        value={appointmentDate ? format(appointmentDate, "HH:mm") : ""}
                        onChange={(e) => {
                          const time = e.target.value;
                          const [hours, minutes] = time.split(':').map(Number);
                          const newDate = appointmentDate ? new Date(appointmentDate) : new Date();
                          newDate.setHours(hours, minutes);
                          setAppointmentDate(newDate);
                        }}
                        className="w-full"
                      />
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="reason">Reason for Appointment</Label>
            <Textarea
              id="reason"
              placeholder="e.g., Follow-up consultation, general check-up..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="h-32"
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} className="hover:bg-red-700 hover:text-white">Cancel</Button>
          <Button type="button" onClick={handleSave}>{isEditMode ? 'Save Changes' : 'Schedule Appointment'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
