'use client';
import { useState, useEffect } from 'react';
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
    'Doctor': ['dashboard', 'client-management', 'consultation', 'medicine-inventory', 'reports', 'analytics', 'account-management', 'notification', 'settings'],
    'Nurse': ['dashboard', 'client-management', 'consultation', 'reports', 'analytics', 'notification'],
};


export function AddUserDialog({ open, onOpenChange }) {
    const [role, setRole] = useState('');
    const [permissions, setPermissions] = useState<string[]>([]);

    useEffect(() => {
        if (role) {
            setPermissions(rolePermissions[role] || []);
        } else {
            setPermissions([]);
        }
    }, [role]);

    const handlePermissionChange = (moduleId: string, checked: boolean) => {
        setPermissions(prev => 
            checked ? [...prev, moduleId] : prev.filter(id => id !== moduleId)
        );
    };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add New Account</DialogTitle>
          <DialogDescription>
            Fill in the details below to create a new user account.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
          <div className="space-y-4">
             <div className="space-y-2">
                <Label htmlFor="fullName">
                Full Name
                </Label>
                <Input id="fullName" placeholder="e.g., John Doe" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="email">
                Email
                </Label>
                <Input id="email" type="email" placeholder="e.g., john.doe@example.com" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="password">
                Password
                </Label>
                <Input id="password" type="password" placeholder="Enter a secure password" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="role">
                Role
                </Label>
                <Select onValueChange={setRole} value={role}>
                    <SelectTrigger>
                        <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Doctor">Doctor</SelectItem>
                        <SelectItem value="Nurse">Nurse</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="flex items-center space-x-3 pt-2">
                <Switch id="status" defaultChecked/>
                <div className="space-y-0.5">
                    <Label htmlFor="status">Account Status</Label>
                    <p className="text-xs text-muted-foreground">
                        Set the user account to active or inactive.
                    </p>
                </div>
            </div>
          </div>
          <div className="space-y-4">
            <h3 className="font-semibold">System Module Access</h3>
            <div className="space-y-3 rounded-md border p-4">
                {modules.map(module => (
                    <div key={module.id} className="flex items-center space-x-3">
                        <Checkbox 
                            id={`perm-${module.id}`}
                            checked={permissions.includes(module.id)}
                            onCheckedChange={(checked) => handlePermissionChange(module.id, !!checked)}
                        />
                        <Label htmlFor={`perm-${module.id}`} className="font-normal">
                            {module.label}
                        </Label>
                    </div>
                ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              Cancel
            </Button>
          </DialogClose>
          <Button type="submit">Create User</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
