'use client';
import { useState, useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import {
  MoreHorizontal,
  PlusCircle,
  Pencil,
  XCircle,
  CheckCircle2,
  KeyRound,
  Trash,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AddUserDialog } from './add-user-dialog';
import { useFirestore, useCollection, useMemoFirebase, deleteDocumentNonBlocking, useAuth } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { DeleteUserDialog } from './delete-user-dialog';
import { sendPasswordResetEmail } from 'firebase/auth';

export function UserTable() {
    const [isAddUserOpen, setAddUserOpen] = useState(false);
    const [isEditUserOpen, setEditUserOpen] = useState(false);
    const [isDeleteUserOpen, setDeleteUserOpen] = useState(false);
    const [userToEdit, setUserToEdit] = useState(null);
    const [userToDelete, setUserToDelete] = useState(null);
    const firestore = useFirestore();
    const auth = useAuth();
    const { toast } = useToast();

    const usersQuery = useMemoFirebase(() => 
        firestore ? collection(firestore, 'users') : null
    , [firestore]);

    const { data: usersData, isLoading } = useCollection(usersQuery);

    const handleEditUser = (user) => {
        setUserToEdit(user);
        setEditUserOpen(true);
    };

    const handleDeleteUser = (user) => {
        setUserToDelete(user);
        setDeleteUserOpen(true);
    };

    const confirmDelete = () => {
        if (!firestore || !userToDelete) return;

        const userDocRef = doc(firestore, 'users', userToDelete.id);
        deleteDocumentNonBlocking(userDocRef);

        toast({
            title: "User Deleted",
            description: `The account for ${userToDelete.name} has been deleted.`,
        });

        setDeleteUserOpen(false);
        setUserToDelete(null);
    };
    
    const handleResetPassword = async (email) => {
        try {
            await sendPasswordResetEmail(auth, email);
            toast({
                title: 'Password Reset Email Sent',
                description: `A password reset link has been sent to ${email}.`,
            });
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Could not send password reset email. Please try again later.',
            });
            console.error("Error sending password reset email:", error);
        }
    };


  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Users</CardTitle>
              <CardDescription>
                A list of all system users.
              </CardDescription>
            </div>
            <Button size="sm" className="h-8 gap-1" onClick={() => {
              setUserToEdit(null);
              setAddUserOpen(true);
            }}>
              <PlusCircle className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Add Account
              </span>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Full Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Created At</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={index}>
                    <TableCell colSpan={6}>
                      <Skeleton className="h-8" />
                    </TableCell>
                  </TableRow>
                ))
              )}
              {usersData?.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                      <Badge variant={user.role === 'Admin' ? 'default' : user.role === 'Doctor' ? 'secondary' : 'outline'}>{user.role}</Badge>
                  </TableCell>
                  <TableCell>{user.createdAt ? new Date(user.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                        {user.status === 'Active' ? <CheckCircle2 className="h-4 w-4 text-green-500" /> : <XCircle className="h-4 w-4 text-red-500" />}
                        {user.status}
                    </div>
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
                        <DropdownMenuItem onClick={() => handleEditUser(user)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleResetPassword(user.email)}>
                          <KeyRound className="mr-2 h-4 w-4" />
                          Reset Password
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive hover:bg-destructive hover:text-destructive-foreground focus:bg-destructive focus:text-destructive-foreground" onClick={() => handleDeleteUser(user)}>
                            <Trash className="mr-2 h-4 w-4" />
                            Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <AddUserDialog open={isAddUserOpen} onOpenChange={setAddUserOpen} user={null} />
      {userToEdit && <AddUserDialog open={isEditUserOpen} onOpenChange={setEditUserOpen} user={userToEdit} />}
      <DeleteUserDialog
        open={isDeleteUserOpen}
        onOpenChange={setDeleteUserOpen}
        onConfirm={confirmDelete}
        userName={userToDelete?.name}
      />
    </>
  );
}
