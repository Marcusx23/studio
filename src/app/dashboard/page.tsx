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
import { useAuth, useUser as useAuthUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Image from 'next/image';
import Link from 'next/link';

function DashboardHeader() {
  const { toggleSidebar } = useSidebar();
  const { user } = useAuthUser();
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
      <div className="flex items-center gap-2">
        <Avatar>
          <AvatarImage src="https://i.pravatar.cc/150?u=a042581f4e29026024d" />
          <AvatarFallback>{user?.displayName?.charAt(0) ?? user?.email?.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="text-sm">
          <div>{user?.displayName ?? 'Admin User'}</div>
          <div className="text-xs text-muted-foreground">{user?.email}</div>
        </div>
      </div>
       <Button variant="ghost" size="icon" onClick={handleSignOut}>
        <LogOut className="h-5 w-5" />
      </Button>
    </header>
  );
}

const StatCard = ({ title, value, change, icon: Icon }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      <Icon className="h-4 w-4 text-muted-foreground" />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
      <p className="text-xs text-muted-foreground">{change}</p>
    </CardContent>
  </Card>
);

const GroupCard = ({ title, count, icon: Icon }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
         <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{count}</div>
      </CardContent>
    </Card>
);


export default function DashboardPage() {
  const { user, isUserLoading } = useAuthUser();
  const router = useRouter();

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
              <HeartPulse className="w-6 h-6 text-primary" />
              <div className="flex flex-col items-start group-data-[collapsible=icon]:hidden">
                <span className="text-lg">MediPredict</span>
                <span className="text-xs text-muted-foreground">Proactive School Health</span>
              </div>
            </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Dashboard" isActive>
                <Link href="/dashboard">
                  <Home />
                  <span>Dashboard</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Client Management">
                 <Link href="/client-management">
                    <Users />
                    <span>Client Management</span>
                 </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
             <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Consultation">
                <Link href="/consultation">
                    <Stethoscope />
                    <span>Consultation</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Medicine Inventory">
                <Link href="/inventory">
                    <Pill />
                    <span>Medicine Inventory</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Reports">
                <Link href="/reports">
                    <BarChart />
                    <span>Reports</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Analytics">
                <Link href="/analytics">
                    <LineChart />
                    <span>Analytics</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
           <SidebarMenu>
             <SidebarMenuItem>
              <SidebarMenuButton tooltip="Account Management" asChild>
                <Link href="/account-management">
                  <User />
                  <span>Account Management</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
             <SidebarMenuItem>
              <SidebarMenuButton tooltip="Notifications">
                <BellDot />
                <span>Notifications</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
             <SidebarMenuItem>
              <SidebarMenuButton tooltip="Settings">
                <Settings />
                <span>Settings</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <DashboardHeader />
        <main className="flex-1 p-4 sm:p-6 bg-muted/40">
           <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Clients" value="1,234" change="+23 than last week" icon={Users} />
            <StatCard title="Active Clients" value="892" change="+10% from last month" icon={Users} />
            <StatCard title="Consultations" value="345" change="This month" icon={Stethoscope} />
            <StatCard title="Medicines" value="89" change="Items in stock" icon={Pill} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
              <GroupCard title="Total STEM Students" count="350" icon={Users} />
              <GroupCard title="Total HUMMS Students" count="280" icon={Users} />
              <GroupCard title="Total ABM Students" count="220" icon={Users} />
              <GroupCard title="Total ICT Students" count="180" icon={Users} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
            <Card className="lg:col-span-2">
                 <CardHeader>
                    <CardTitle>Recent Consultations</CardTitle>
                </CardHeader>
                <CardContent>
                    <p>A table or list of recent consultations will go here.</p>
                     <Button asChild className="mt-4">
                        <Link href="/consultation">View All</Link>
                    </Button>
                </CardContent>
            </Card>
             <Card className="relative overflow-hidden">
                <Image src="https://picsum.photos/seed/promo/600/400" alt="Promotional image" fill className="object-cover" />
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
