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
import { useAuth, useUser as useAuthUser, useFirestore, useCollection, useMemoFirebase, useUserProfile } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import Image from 'next/image';
import Link from 'next/link';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import { startOfMonth, format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { DraftConsultationsCard } from './draft-consultations-card';
import { useInventoryStatus } from '@/hooks/use-inventory-status';
import { cn } from '@/lib/utils';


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

const StatCard = ({ title, value, isLoading, icon: Icon, description }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      <Icon className="h-4 w-4 text-muted-foreground" />
    </CardHeader>
    <CardContent>
      {isLoading ? (
        <>
            <Skeleton className="h-8 w-20 mb-2" />
            <Skeleton className="h-4 w-32" />
        </>
      ) : (
        <>
            <div className="text-2xl font-bold">{value}</div>
            <p className="text-xs text-muted-foreground">{description}</p>
        </>
      )}
    </CardContent>
  </Card>
);

export default function DashboardPage() {
  const { isUserLoading } = useAuthUser();
  const { user, userProfile } = useUserProfile();
  const router = useRouter();
  const firestore = useFirestore();
  const { inventoryNeedsAttention } = useInventoryStatus();

  const clientsQuery = useMemoFirebase(() => 
    firestore ? collection(firestore, 'clients') : null
  , [firestore]);
  const { data: clientsData, isLoading: clientsLoading } = useCollection(clientsQuery);

  const consultationsQuery = useMemoFirebase(() => 
    firestore ? query(collection(firestore, 'consultations'), where('dateTime', '>=', startOfMonth(new Date()))) : null
  , [firestore]);
  const { data: monthlyConsultations, isLoading: consultationsLoading } = useCollection(consultationsQuery);

  const inventoryQuery = useMemoFirebase(() => 
    firestore ? collection(firestore, 'inventory') : null
  , [firestore]);
  const { data: inventoryData, isLoading: inventoryLoading } = useCollection(inventoryQuery);

  const recentConsultationsQuery = useMemoFirebase(() =>
    firestore ? query(collection(firestore, 'consultations'), orderBy('dateTime', 'desc'), limit(5)) : null
  , [firestore]);
  const { data: recentConsultations, isLoading: recentConsultationsLoading } = useCollection(recentConsultationsQuery);

  const studentStats = useMemo(() => {
    if (!clientsData) return { STEM: 0, HUMSS_ASSH: 0, ABM_BE: 0, ICT: 0 };
    return clientsData.reduce((acc, client) => {
        const strand = client.academics?.strand;
        if(strand) {
            if (strand.includes('STEM')) acc.STEM++;
            else if (strand.includes('HUMSS') || strand.includes('ASSH')) acc.HUMSS_ASSH++;
            else if (strand.includes('ABM') || strand.includes('BE')) acc.ABM_BE++;
            else if (strand.includes('ICT') || strand.includes('TVL') || strand.includes('TechPro')) acc.ICT++;
        }
        return acc;
    }, { STEM: 0, HUMSS_ASSH: 0, ABM_BE: 0, ICT: 0 });
  }, [clientsData]);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);


  if (isUserLoading || !user) {
    return (
        <div className="flex items-center justify-center min-h-screen">
            Loading...
        </div>
    );
  }


  return (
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
              <SidebarMenuButton asChild tooltip="Dashboard" isActive>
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
                    <Pill className={cn(inventoryNeedsAttention && 'text-red-500')} />
                    <span className={cn(inventoryNeedsAttention && 'text-red-500')}>Medicine Inventory</span>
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
        <main className="flex-1 p-4 sm:p-6 bg-muted/40">
           <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Clients" value={clientsData?.length ?? 0} isLoading={clientsLoading} description="All registered individuals" icon={Users} />
            <StatCard title="Consultations" value={monthlyConsultations?.length ?? 0} isLoading={consultationsLoading} description="This month" icon={Stethoscope} />
            <StatCard title="Medicines" value={inventoryData?.length ?? 0} isLoading={inventoryLoading} description="Items in stock" icon={Pill} />
             <StatCard title="Active Clients" value={clientsData?.length ?? 0} isLoading={clientsLoading} description="Number of active clients" icon={Users} />
          </div>

          {userProfile?.role !== 'Doctor' && userProfile?.role !== 'Nurse' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
                <StatCard title="Total STEM Students" value={studentStats.STEM} isLoading={clientsLoading} description="Senior High" icon={Users} />
                <StatCard title="Total HUMSS/ASSH Students" value={studentStats.HUMSS_ASSH} isLoading={clientsLoading} description="Senior High" icon={Users} />
                <StatCard title="Total ABM/BE Students" value={studentStats.ABM_BE} isLoading={clientsLoading} description="Senior High" icon={Users} />
                <StatCard title="Total TVL/TechPro" value={studentStats.ICT} isLoading={clientsLoading} description="Senior High" icon={Users} />
            </div>
          )}
          
          <div className="grid grid-cols-1 gap-6 mt-6">
            <DraftConsultationsCard />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
            <Card className="lg:col-span-2">
                 <CardHeader>
                    <CardTitle>Recent Consultations</CardTitle>
                    <CardDescription>A list of the 5 most recent consultations.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Client Name</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Diagnosis</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {recentConsultationsLoading && Array.from({length: 5}).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell colSpan={3}><Skeleton className="h-6" /></TableCell>
                                </TableRow>
                            ))}
                            {recentConsultations?.map(c => (
                                <TableRow key={c.id}>
                                    <TableCell>{c.clientName}</TableCell>
                                    <TableCell>{c.dateTime ? format(c.dateTime.toDate(), 'PP') : 'N/A'}</TableCell>
                                    <TableCell>{c.diagnosis}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                     <Button asChild className="mt-4">
                        <Link href="/consultation">View All</Link>
                    </Button>
                </CardContent>
            </Card>
             <Card className="relative overflow-hidden">
                <Image src="https://picsum.photos/seed/promo/600/400" alt="Promotional image" fill className="object-cover" data-ai-hint="clinic health" />
                <div className="absolute inset-0 bg-black/40" />
                 <div className="relative h-full flex flex-col justify-end p-6 text-white">
                    <h3 className="text-xl font-bold">Work with Us</h3>
                    <p className="text-sm text-white/80">Join our team of dedicated professionals.</p>
                    <Button variant="secondary" className="mt-4 w-fit">
                        Read More
                    </Button>
                 </div>
            </Card>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
