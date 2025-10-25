'use client';
import { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
} from '@/components/ui/dropdown-menu';
import {
  File,
  ListFilter,
  MoreHorizontal,
  PlusCircle,
  Search,
  Trash,
  Pencil,
  Eye,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AddClientDialog } from './add-client-dialog';

const clientsData = [
  {
    id: '1',
    lastName: 'Doe',
    firstName: 'John',
    category: 'Student',
    studentNo: '2021-0001',
    academicDetails: 'Grade 12 - STEM',
    contactPerson: 'Jane Doe (Mother)',
    lastVisit: '2023-10-26',
  },
  {
    id: '2',
    lastName: 'Smith',
    firstName: 'Jane',
    category: 'Teacher',
    studentNo: 'N/A',
    academicDetails: 'Mathematics Dept.',
    contactPerson: 'John Smith (Husband)',
    lastVisit: '2023-10-25',
  },
  {
    id: '3',
    lastName: 'Williams',
    firstName: 'Peter',
    category: 'Student',
    studentNo: '2022-0012',
    academicDetails: 'Grade 11 - HUMMS',
    contactPerson: 'Mary Williams (Mother)',
    lastVisit: '2023-09-15',
  },
];

export default function ClientTable() {
  const [isAddClientOpen, setAddClientOpen] = useState(false);

  return (
    <>
      <Tabs defaultValue="all">
        <div className="flex items-center">
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="archived" className="hidden sm:flex">
              Archived
            </TabsTrigger>
          </TabsList>
          <div className="ml-auto flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1">
                  <ListFilter className="h-3.5 w-3.5" />
                  <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                    Filter
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Filter by</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem checked>
                  Category
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem>School Level</DropdownMenuCheckboxItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" variant="outline" className="h-8 gap-1">
              <File className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Import CSV
              </span>
            </Button>
            <Button
              size="sm"
              className="h-8 gap-1"
              onClick={() => setAddClientOpen(true)}
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Add Client
              </span>
            </Button>
          </div>
        </div>
        <TabsContent value="all">
          <Card>
            <CardHeader>
              <CardTitle>Client Management</CardTitle>
              <CardDescription>
                Manage your clients and view their details.
              </CardDescription>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search by name or student number..."
                  className="w-full pl-8 sm:w-[300px]"
                />
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Last Name</TableHead>
                    <TableHead>First Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Student No/LRN</TableHead>
                    <TableHead>Academic Details</TableHead>
                    <TableHead>Contact Person</TableHead>
                    <TableHead>Date of Last Visit</TableHead>
                    <TableHead>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clientsData.map((client) => (
                    <TableRow key={client.id}>
                      <TableCell>{client.lastName}</TableCell>
                      <TableCell>{client.firstName}</TableCell>
                      <TableCell>{client.category}</TableCell>
                      <TableCell>{client.studentNo}</TableCell>
                      <TableCell>{client.academicDetails}</TableCell>
                      <TableCell>{client.contactPerson}</TableCell>
                      <TableCell>
                        {new Date(client.lastVisit).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              aria-haspopup="true"
                              size="icon"
                              variant="ghost"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                              <span className="sr-only">Toggle menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <Button variant="ghost" className="w-full justify-start text-sm px-2">
                                <Eye className="mr-2 h-4 w-4"/>
                                View
                            </Button>
                             <Button variant="ghost" className="w-full justify-start text-sm px-2">
                                <Pencil className="mr-2 h-4 w-4"/>
                                Edit
                            </Button>
                             <Button variant="ghost" className="w-full justify-start text-sm px-2 text-red-600 hover:text-red-700">
                                <Trash className="mr-2 h-4 w-4"/>
                                Delete
                            </Button>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
            <CardFooter>
              <div className="text-xs text-muted-foreground">
                Showing <strong>1–{clientsData.length}</strong> of{' '}
                <strong>{clientsData.length}</strong> items
              </div>
              <div className="ml-auto">
                <Button variant="outline" size="sm">Previous</Button>
                <Button variant="outline" size="sm" className="ml-2">Next</Button>
              </div>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>
      <AddClientDialog open={isAddClientOpen} onOpenChange={setAddClientOpen} />
    </>
  );
}