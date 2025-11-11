'use client';

import {
  Bell,
  Home,
  Users,
  Stethoscope,
  Pill,
  BarChart,
  LineChart,
  User,
  BellDot,
  Settings,
  LogOut,
  Laptop,
  HeartPulse,
  MoreVertical,
  CalendarPlus,
} from 'lucide-react';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarTrigger,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  useSidebar,
  SidebarInset,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth, useUser as useAuthUser, useUserProfile, useCollection, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useInventoryStatus } from '@/hooks/use-inventory-status';
import { cn } from '@/lib/utils';
import { FollowUpTable } from './follow-up-table';
import { AppointmentTable } from './appointment-table';
import { NewAppointmentDialog } from './new-appointment-dialog';
import { NewConsultationDialog } from '../consultation/new-consultation-dialog';
import { RecommendationTable } from './recommendation-table';
import { PrescriptionDialog } from './prescription-dialog';
import { collection, query, where, doc, deleteDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { DeleteClientDialog } from '../client-management/delete-client-dialog';


function DashboardHeader() {
  const { toggleSidebar } = useSidebar();
  const { user, userProfile } = useUserProfile();
  const auth = useAuth();
  const router = useRouter();

  const handleSignOut = () => {
    auth.signOut();
    router.push('/login');
  };

  return (
    <header className="flex h-14 items-center gap-4 border-b bg-background px-4 lg:h-[60px] lg:px-6">
      <SidebarTrigger className="md:hidden" />
      <div className="w-full flex-1">
        {/* Can add a search bar here if needed */}
      </div>
      <Button variant="ghost" size="icon">
        <Laptop className="h-5 w-5" />
      </Button>
      <Button variant="ghost" size="icon" className="relative">
        <Bell className="h-5 w-5" />
        <span className="absolute top-1 right-1 flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
        </span>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
           <Button variant="ghost" className="relative flex items-center gap-3 px-2">
            <Avatar className="h-8 w-8">
              <AvatarImage src={user?.photoURL ?? undefined} />
              <AvatarFallback>{userProfile?.name?.charAt(0) ?? user?.email?.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="hidden md:flex flex-col items-start">
                <span className="text-sm font-medium">{userProfile?.name ?? user?.email}</span>
                <span className="text-xs text-muted-foreground">{userProfile?.role}</span>
            </div>
            <MoreVertical className="h-5 w-5 hidden md:block" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>My Account</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/profile">
                <User className="mr-2 h-4 w-4" />
                <span>Profile</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleSignOut}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>Log out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}

export default function AppointmentPage() {
  const { user, isUserLoading } = useAuthUser();
  const { userProfile } = useUserProfile();
  const router = useRouter();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { inventoryNeedsAttention } = useInventoryStatus();
  const [isNewAppointmentOpen, setNewAppointmentOpen] = useState(false);
  const [isNewConsultationOpen, setNewConsultationOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [consultationFromAppointment, setConsultationFromAppointment] = useState(null);
  const [appointmentsForRecommendation, setAppointmentsForRecommendation] = useState<any[]>([]);
  const [isPrescriptionOpen, setPrescriptionOpen] = useState(false);
  const [appointmentForPrescription, setAppointmentForPrescription] = useState(null);
  const [prescriptionDialogMode, setPrescriptionDialogMode] = useState<'view' | 'edit'>('edit');
  const [appointmentToDelete, setAppointmentToDelete] = useState<any | null>(null);
  const [isDeleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Fetch appointments that should be in the recommendation table
  const recommendationQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
        collection(firestore, 'appointments'),
        where('status', 'in', ['completed', 'for_recommendation'])
    );
  }, [firestore, user]);

  const { data: initialRecommendationData } = useCollection(recommendationQuery);

  // Merge Firestore data with local state
  const allAppointmentsForRecommendation = useMemo(() => {
    const combined = [...appointmentsForRecommendation];
    if (initialRecommendationData) {
        initialRecommendationData.forEach(firestoreAppt => {
            if (!combined.some(localAppt => localAppt.id === firestoreAppt.id)) {
                combined.push(firestoreAppt);
            }
        });
    }
    return combined;
  }, [appointmentsForRecommendation, initialRecommendationData]);


  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);
  
  const handleOpenDialog = (client = null) => {
    setSelectedClient(client);
    setNewAppointmentOpen(true);
  };

  const handleOpenConsultationDialog = (appointment) => {
    setConsultationFromAppointment(appointment);
    setNewConsultationOpen(true);
  };
  
  const handleAddToRecommendation = (appointment) => {
    setAppointmentsForRecommendation(prev => {
        if (prev.find(a => a.id === appointment.id)) return prev;
        
        if (firestore) {
            const appointmentDocRef = doc(firestore, 'appointments', appointment.id);
            updateDocumentNonBlocking(appointmentDocRef, { status: 'for_recommendation' });
        }

        return [...prev, {...appointment, status: 'for_recommendation'}];
    });
  }

  const handleOpenPrescription = (appointment, mode: 'view' | 'edit' = 'edit') => {
    if (mode === 'edit' && firestore && appointment.status !== 'for_recommendation') {
        const appointmentDocRef = doc(firestore, 'appointments', appointment.id);
        updateDocumentNonBlocking(appointmentDocRef, { status: 'for_recommendation' });
    }
    setAppointmentForPrescription(appointment);
    setPrescriptionDialogMode(mode);
    setPrescriptionOpen(true);
  }

  const handleRecommendationComplete = (appointmentId: string) => {
    setAppointmentsForRecommendation(prev => prev.filter(a => a.id !== appointmentId));
  }

  const handleDeleteAppointment = (appointment: any) => {
    setAppointmentToDelete(appointment);
    setDeleteConfirmOpen(true);
  };

  const confirmDeleteAppointment = async () => {
    if (!firestore || !appointmentToDelete) return;
    try {
        await deleteDoc(doc(firestore, 'appointments', appointmentToDelete.id));
        toast({
            title: 'Appointment Deleted',
            description: `The appointment for ${appointmentToDelete.clientName} has been deleted.`,
        });
        setAppointmentsForRecommendation(prev => prev.filter(a => a.id !== appointmentToDelete.id));
    } catch (error) {
        toast({
            variant: 'destructive',
            title: 'Error Deleting',
            description: 'There was a problem deleting the appointment.'
        });
    } finally {
        setDeleteConfirmOpen(false);
        setAppointmentToDelete(null);
    }
  };


  if (isUserLoading || !user) {
    return (
        <div className="flex items-center justify-center min-h-screen">
            Loading...
        </div>
    );
  }

  return (
    <>
      <SidebarProvider>
        <Sidebar side="left" variant="sidebar" collapsible="icon">
          <SidebarHeader className="h-14 lg:h-[60px] flex items-center justify-center">
              <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
                <HeartPulse className="w-8 h-8 text-primary" />
                 <div className="flex flex-col items-start group-data-[collapsible=icon]:hidden">
                  <span className="text-lg">MediPredict</span>
                  <span className="text-xs text-muted-foreground">Proactive School Health</span>
                </div>
              </Link>
          </SidebarHeader>
          <SidebarContent>
            <SidebarMenu>
              {userProfile?.permissions?.includes('dashboard') && (
              <SidebarMenuItem>
                 <SidebarMenuButton asChild tooltip="Dashboard">
                  <Link href="/dashboard">
                    <Home />
                    <span>Dashboard</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              )}
              {userProfile?.permissions?.includes('client-management') && (
              <SidebarMenuItem>
                 <SidebarMenuButton asChild tooltip="Client Management">
                   <Link href="/client-management">
                      <Users />
                      <span>Client Management</span>
                   </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              )}
              {userProfile?.permissions?.includes('appointment') && (
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Appointment" isActive>
                   <Link href="/appointment">
                      <CalendarPlus />
                      <span>Appointment</span>
                   </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              )}
              {userProfile?.permissions?.includes('consultation') && (
               <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Consultation">
                  <Link href="/consultation">
                      <Stethoscope />
                      <span>Consultation</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              )}
              {userProfile?.permissions?.includes('medicine-inventory') && (
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Medicine Inventory">
                  <Link href="/inventory">
                    <Pill className={cn(inventoryNeedsAttention && 'text-foreground')} />
                    <span className={cn(inventoryNeedsAttention && 'text-foreground')}>Medicine Inventory</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              )}
              {userProfile?.permissions?.includes('reports') && (
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Reports">
                  <Link href="/reports">
                      <BarChart />
                      <span>Reports</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              )}
              {userProfile?.permissions?.includes('analytics') && (
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Analytics">
                  <Link href="/analytics">
                      <LineChart />
                      <span>Analytics</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarContent>
          <SidebarFooter>
             <SidebarMenu>
              {userProfile?.permissions?.includes('account-management') && (
               <SidebarMenuItem>
                <SidebarMenuButton tooltip="Account Management" asChild>
                  <Link href="/account-management">
                    <User />
                    <span>Account Management</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              )}
              {userProfile?.permissions?.includes('notification') && (
               <SidebarMenuItem>
                <SidebarMenuButton tooltip="Notifications">
                  <BellDot />
                  <span>Notifications</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              )}
              {userProfile?.permissions?.includes('settings') && (
               <SidebarMenuItem>
                <SidebarMenuButton tooltip="Settings">
                  <Settings />
                  <span>Settings</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset>
          <DashboardHeader />
          <main className="flex-1 p-4 sm:p-6 bg-muted/40 space-y-6">
             <div className="mb-6">
                  <h1 className="text-2xl font-semibold">Appointment Management</h1>
                  <p className="text-muted-foreground">Identify clients who may require a follow-up and manage appointments.</p>
             </div>
             <FollowUpTable onNewAppointment={handleOpenDialog} />
             <AppointmentTable 
                onNewAppointment={handleOpenDialog} 
                onReschedule={handleOpenDialog} 
                onAddToRecommendation={handleAddToRecommendation}
                appointmentsForRecommendation={allAppointmentsForRecommendation}
             />
             <RecommendationTable 
                appointments={allAppointmentsForRecommendation}
                onOpenPrescription={handleOpenPrescription}
                onDeleteAppointment={handleDeleteAppointment}
             />
          </main>
        </SidebarInset>
      </SidebarProvider>
      <NewAppointmentDialog
        open={isNewAppointmentOpen}
        onOpenChange={setNewAppointmentOpen}
        client={selectedClient}
      />
      <NewConsultationDialog
        open={isNewConsultationOpen}
        onOpenChange={setNewConsultationOpen}
        consultation={consultationFromAppointment}
      />
       <PrescriptionDialog
        open={isPrescriptionOpen}
        onOpenChange={setPrescriptionOpen}
        appointment={appointmentForPrescription}
        onComplete={handleRecommendationComplete}
        mode={prescriptionDialogMode}
       />
        <DeleteClientDialog
            open={isDeleteConfirmOpen}
            onOpenChange={setDeleteConfirmOpen}
            onConfirm={confirmDeleteAppointment}
            clientName={appointmentToDelete?.clientName}
        />
    </>
  );
}
