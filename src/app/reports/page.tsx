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
  FileText,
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
import { useAuth, useUser as useAuthUser, useUserProfile } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { GenerateReportDialog } from './generate-report-dialog';
import { ViewReportDialog } from './view-report-dialog';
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

const ReportCard = ({ title, description, onGenerate }) => (
    <Card>
        <CardHeader>
            <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                {title}
            </CardTitle>
            <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardFooter>
            <Button onClick={onGenerate}>Generate Report</Button>
        </CardFooter>
    </Card>
)

export default function ReportsPage() {
  const { user, isUserLoading } = useAuthUser();
  const { userProfile } = useUserProfile();
  const router = useRouter();
  const [isGenerateOpen, setGenerateOpen] = useState(false);
  const [isViewOpen, setViewOpen] = useState(false);
  const [reportType, setReportType] = useState<string | null>(null);
  const [reportData, setReportData] = useState<any>(null);
  const { inventoryNeedsAttention } = useInventoryStatus();

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  const handleGenerateClick = (type: string) => {
    setReportType(type);
    setGenerateOpen(true);
  };
  
  const handleReportGenerated = (data: any) => {
    setReportData(data);
    setGenerateOpen(false);
    setViewOpen(true);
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
                <SidebarMenuButton asChild tooltip="Appointment">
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
                <SidebarMenuButton asChild tooltip="Reports" isActive>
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
             <div className="mb-6">
                  <h1 className="text-2xl font-semibold">Reports</h1>
                  <p className="text-muted-foreground">Generate and export detailed reports from clinic and health data for monitoring and decision-making.</p>
             </div>
             <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2">
                  <ReportCard 
                      title="Daily/Weekly Clinic Activity Log"
                      description="Displays detailed records of every clinic visit, including patient information, symptoms, diagnosis, treatment, and consultation date."
                      onGenerate={() => handleGenerateClick('Clinic Activity Log')}
                  />
                   <ReportCard 
                      title="Academic Group Health Report"
                      description="Compares health trends between different academic groups (e.g., STEM vs HUMSS students)."
                      onGenerate={() => handleGenerateClick('Academic Group Health')}
                  />
                   <ReportCard 
                      title="Consultation Trends Report"
                      description="Analyzes consultation frequency across various time periods to identify patterns or seasonal health trends."
                      onGenerate={() => handleGenerateClick('Consultation Trends')}
                  />
                   <ReportCard 
                      title="Medicine Dispensation & Usage Report"
                      description="Tracks which medicines are dispensed most often to help in monitoring stock usage and planning inventory."
                      onGenerate={() => handleGenerateClick('Medicine Dispensation & Usage')}
                  />
             </div>
          </main>
        </SidebarInset>
      </SidebarProvider>
      
      {reportType && (
        <GenerateReportDialog
            open={isGenerateOpen}
            onOpenChange={setGenerateOpen}
            reportType={reportType}
            onReportGenerated={handleReportGenerated}
        />
      )}

      {reportData && (
        <ViewReportDialog
            open={isViewOpen}
            onOpenChange={setViewOpen}
            reportData={reportData}
        />
      )}
    </>
  );
}
