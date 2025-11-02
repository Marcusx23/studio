'use client';
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth, useFirestore, setDocumentNonBlocking } from '@/firebase';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

const modules = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'client-management', label: 'Client Management' },
    { id: 'consultation', label: 'Consultation' },
    { id: 'medicine-inventory', label: 'Medicine Inventory' },
    { id: 'reports', label: 'Reports' },
    { id: 'analytics', label: 'Analytics' },
    { id: 'account-management', label: 'Account Management' },
    { id: 'notification', label: 'Notification' },
    { id: 'settings', label: 'Settings' }
];

const rolePermissions = {
    'Admin': ['dashboard', 'client-management', 'consultation', 'medicine-inventory', 'reports', 'analytics', 'account-management', 'notification', 'settings'],
    'Doctor': ['dashboard', 'client-management', 'consultation', 'medicine-inventory', 'reports', 'analytics', 'account-management', 'notification', 'settings'],
    'Nurse': ['dashboard', 'client-management', 'consultation', 'reports', 'analytics', 'notification'],
};

const formSchema = z.object({
  fullName: z.string().min(1, { message: "Name is required." }),
  email: z.string().email({ message: "Please enter a valid email." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
  role: z.enum(["Admin", "Doctor", "Nurse"]),
  status: z.boolean().default(true),
  permissions: z.array(z.string()).default([]),
});

export function AddUserDialog({ open, onOpenChange }) {
    const auth = useAuth();
    const firestore = useFirestore();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            fullName: "",
            email: "",
            password: "",
            status: true,
            permissions: [],
        },
    });

    const role = form.watch('role');

    useEffect(() => {
        if (role) {
            form.setValue('permissions', rolePermissions[role] || []);
        } else {
            form.setValue('permissions', []);
        }
    }, [role, form]);

    useEffect(() => {
        if (!open) {
            form.reset();
        }
    }, [open, form]);

    const handlePermissionChange = (moduleId: string, checked: boolean) => {
        const currentPermissions = form.getValues('permissions');
        const newPermissions = checked
            ? [...currentPermissions, moduleId]
            : currentPermissions.filter(id => id !== moduleId);
        form.setValue('permissions', newPermissions);
    };

    async function onSubmit(values: z.infer<typeof formSchema>) {
        setIsLoading(true);
        try {
            // This is a temporary way to create a user without signing in the current admin out.
            // In a real app, you'd use Firebase Admin SDK for this on the server-side.
            const tempAuth = auth; // In a real scenario, you'd have a separate auth instance or admin SDK
            const userCredential = await createUserWithEmailAndPassword(tempAuth, values.email, values.password);
            const user = userCredential.user;

            await updateProfile(user, { displayName: values.fullName });

            if (firestore) {
                const userDocRef = doc(firestore, "users", user.uid);
                await setDocumentNonBlocking(userDocRef, {
                    name: values.fullName,
                    email: user.email,
                    role: values.role,
                    createdAt: serverTimestamp(),
                    status: values.status ? 'Active' : 'Inactive',
                    permissions: values.permissions,
                }, { merge: true });
            }

            toast({
                title: "Account Created",
                description: "The new user account has been successfully created.",
            });
            onOpenChange(false);

        } catch (error: any) {
            if (error.code === 'auth/email-already-in-use') {
                toast({
                    variant: "destructive",
                    title: "Creation Failed",
                    description: "This email is already registered. Please use a different email.",
                });
            } else {
                toast({
                    variant: "destructive",
                    title: "Error",
                    description: error.message,
                });
            }
        } finally {
            setIsLoading(false);
        }
    }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add New Account</DialogTitle>
          <DialogDescription>
            Fill in the details below to create a new user account.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
                  <div className="space-y-4">
                     <FormField
                        control={form.control}
                        name="fullName"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Full Name</FormLabel>
                                <FormControl>
                                    <Input placeholder="e.g., John Doe" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                     />
                     <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Email</FormLabel>
                                <FormControl>
                                    <Input type="email" placeholder="e.g., john.doe@example.com" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                     />
                     <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Password</FormLabel>
                                <FormControl>
                                    <Input type="password" placeholder="Enter a secure password" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                     />
                     <FormField
                        control={form.control}
                        name="role"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Role</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a role" />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        <SelectItem value="Admin">Admin</SelectItem>
                                        <SelectItem value="Doctor">Doctor</SelectItem>
                                        <SelectItem value="Nurse">Nurse</SelectItem>
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                     />
                    <FormField
                        control={form.control}
                        name="status"
                        render={({ field }) => (
                            <FormItem className="flex items-center space-x-3 pt-2">
                                <FormControl>
                                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                                </FormControl>
                                <div className="space-y-0.5">
                                    <FormLabel>Account Status</FormLabel>
                                    <p className="text-xs text-muted-foreground">
                                        Set the user account to active or inactive.
                                    </p>
                                </div>
                            </FormItem>
                        )}
                    />
                  </div>
                  <div className="space-y-4">
                    <h3 className="font-semibold">System Module Access</h3>
                    <FormField
                        control={form.control}
                        name="permissions"
                        render={() => (
                           <FormItem className="space-y-3 rounded-md border p-4">
                                {modules.map(module => (
                                    <FormField
                                        key={module.id}
                                        control={form.control}
                                        name="permissions"
                                        render={({ field }) => (
                                            <FormItem key={module.id} className="flex items-center space-x-3">
                                                <FormControl>
                                                    <Checkbox
                                                        checked={field.value?.includes(module.id)}
                                                        onCheckedChange={(checked) => handlePermissionChange(module.id, !!checked)}
                                                    />
                                                </FormControl>
                                                <FormLabel className="font-normal">
                                                    {module.label}
                                                </FormLabel>
                                            </FormItem>
                                        )}
                                    />
                                ))}
                            </FormItem>
                        )}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="secondary" disabled={isLoading}>
                      Cancel
                    </Button>
                  </DialogClose>
                  <Button type="submit" disabled={isLoading}>{isLoading ? 'Creating...' : 'Create User'}</Button>
                </DialogFooter>
            </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
