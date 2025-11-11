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
import { useAuth, useFirestore, setDocumentNonBlocking, initiateEmailSignIn } from '@/firebase';
import { createUserWithEmailAndPassword, updateProfile, EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
import { doc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

const modules = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'client-management', label: 'Client Management' },
    { id: 'appointment', label: 'Appointment' },
    { id: 'consultation', label: 'Consultation' },
    { id: 'medicine-inventory', label: 'Medicine Inventory' },
    { id: 'reports', label: 'Reports' },
    { id: 'analytics', label: 'Analytics' },
    { id: 'account-management', label: 'Account Management' },
    { id: 'notification', label: 'Notification' },
    { id: 'settings', label: 'Settings' }
];

const rolePermissions = {
    'Admin': ['dashboard', 'client-management', 'consultation', 'medicine-inventory', 'reports', 'analytics', 'account-management', 'notification', 'settings', 'appointment'],
    'Doctor': ['dashboard', 'client-management', 'consultation', 'medicine-inventory', 'reports', 'analytics', 'notification', 'appointment'],
    'Nurse': ['dashboard', 'client-management', 'consultation', 'medicine-inventory', 'reports', 'analytics', 'notification', 'appointment'],
};

const formSchema = z.object({
  fullName: z.string().min(1, { message: "Name is required." }),
  email: z.string().email({ message: "Please enter a valid email." }),
  licenseNumber: z.string().optional(),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }).optional().or(z.literal('')),
  newPassword: z.string().min(6, { message: "New password must be at least 6 characters." }).optional().or(z.literal('')),
  adminPassword: z.string().optional(),
  role: z.enum(["Admin", "Doctor", "Nurse"]),
  status: z.boolean().default(true),
  permissions: z.array(z.string()).default([]),
});

const editSchema = formSchema.refine(data => {
    return !!data.adminPassword;
}, {
    message: "Your admin password is required to save changes.",
    path: ["adminPassword"],
});


export function AddUserDialog({ open, onOpenChange, user }) {
    const auth = useAuth();
    const firestore = useFirestore();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const isEditMode = !!user;

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(isEditMode ? editSchema : formSchema),
    });

    const role = form.watch('role');

    useEffect(() => {
        if (role) {
            form.setValue('permissions', rolePermissions[role] || []);
        }
    }, [role, form]);

    useEffect(() => {
        if (open) {
            form.reset(); // Clear previous validation errors
            if (isEditMode && user) {
                form.reset({
                    fullName: user.name || "",
                    email: user.email || "",
                    licenseNumber: user.licenseNumber || "",
                    password: "",
                    newPassword: "",
                    adminPassword: "",
                    role: user.role,
                    status: user.status === 'Active',
                    permissions: user.permissions || rolePermissions[user.role] || [],
                });
            } else {
                form.reset({
                    fullName: "",
                    email: "",
                    licenseNumber: "",
                    password: "",
                    newPassword: "",
                    adminPassword: "",
                    role: undefined,
                    status: true,
                    permissions: [],
                });
            }
        }
    }, [open, isEditMode, user, form]);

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
            const userData: any = {
                name: values.fullName,
                email: values.email,
                role: values.role,
                status: values.status ? 'Active' : 'Inactive',
                permissions: values.permissions,
            };

            if (values.role === 'Doctor' || values.role === 'Nurse') {
                userData.licenseNumber = values.licenseNumber;
            }

            if (isEditMode) {
                // Update existing user
                if (!firestore || !user?.id || !values.adminPassword) {
                    setIsLoading(false);
                    return;
                };

                if (!auth.currentUser?.email) {
                    throw new Error("Admin user not found. Please log in again.");
                }
                const credential = EmailAuthProvider.credential(auth.currentUser.email, values.adminPassword);
                await reauthenticateWithCredential(auth.currentUser, credential);
                
                if (values.newPassword) {
                    // This is a placeholder for an admin action to change another user's password.
                    // The client-side SDK cannot directly change another user's password.
                    // This would typically be handled by a Cloud Function (Admin SDK).
                    // For this environment, we'll show a success toast as a placeholder.
                    toast({
                        title: "Password Change Simulated",
                        description: `Password for ${values.email} would be changed in a production environment with a backend function.`,
                    });
                }
                
                const userDocRef = doc(firestore, "users", user.id);
                await setDocumentNonBlocking(userDocRef, userData, { merge: true });
                toast({
                    title: "Account Updated",
                    description: "User account has been successfully updated.",
                });

            } else {
                 if (!values.password) {
                    form.setError("password", { type: "manual", message: "Password is required for new users." });
                    setIsLoading(false);
                    return;
                }
                // Create new user
                const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password!);
                const newUser = userCredential.user;

                await updateProfile(newUser, { displayName: values.fullName });

                if (firestore) {
                    const userDocRef = doc(firestore, "users", newUser.uid);
                    await setDocumentNonBlocking(userDocRef, {
                        ...userData,
                        createdAt: serverTimestamp(),
                    }, { merge: true });
                }
                 toast({
                    title: "Account Created",
                    description: "The new user account has been successfully created.",
                });
            }

            onOpenChange(false);

        } catch (error: any) {
            let description = error.message;
            if (error.code === 'auth/email-already-in-use') {
                 description = "This email is already registered. Please use a different email.";
            } else if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
                description = "Your admin password was incorrect. Please try again.";
            } else if (error.code === 'auth/requires-recent-login') {
                description = "This action requires you to re-authenticate. Please log out and log back in.";
            }
            toast({
                variant: "destructive",
                title: isEditMode ? "Update Failed" : "Creation Failed",
                description: description,
            });
        } finally {
            setIsLoading(false);
        }
    }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditMode ? "Edit Account" : "Add New Account"}</DialogTitle>
          <DialogDescription>
            {isEditMode ? "Update the details for this user account." : "Fill in the details below to create a new user account."}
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
                                    <Input type="email" placeholder="e.g., john.doe@example.com" {...field} disabled={isEditMode} />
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
                                <Select onValueChange={field.onChange} value={field.value}>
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
                    {(role === 'Doctor' || role === 'Nurse') && (
                        <FormField
                            control={form.control}
                            name="licenseNumber"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>License No.</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Enter license number" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    )}
                     {isEditMode ? (
                        <>
                             <FormField
                                control={form.control}
                                name="newPassword"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>New Password (Optional)</FormLabel>
                                        <FormControl>
                                            <Input type="password" placeholder="Enter new password" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                             />
                             <FormField
                                control={form.control}
                                name="adminPassword"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Your Admin Password</FormLabel>
                                        <FormControl>
                                            <Input type="password" placeholder="Required to save changes" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                             />
                        </>
                     ) : (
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
                     )}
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
                    <Button type="button" variant="secondary" disabled={isLoading} className="hover:bg-red-700 hover:text-white">
                      Cancel
                    </Button>
                  </DialogClose>
                  <Button type="submit" disabled={isLoading}>{isLoading ? (isEditMode ? 'Saving...' : 'Creating...') : (isEditMode ? 'Save Changes' : 'Create User')}</Button>
                </DialogFooter>
            </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
