'use client';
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


export function AddUserDialog({ open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add New User</DialogTitle>
          <DialogDescription>
            Fill in the details below to create a new user account.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 py-4">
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
            <Select>
                <SelectTrigger>
                    <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="Admin">Admin</SelectItem>
                    <SelectItem value="Doctor">Doctor</SelectItem>
                    <SelectItem value="Nurse">Nurse</SelectItem>
                    <SelectItem value="Staff">Staff</SelectItem>
                </SelectContent>
            </Select>
          </div>
          <div className="flex items-center space-x-3">
            <Switch id="status" defaultChecked/>
            <div className="space-y-0.5">
                <Label htmlFor="status">Account Status</Label>
                <p className="text-xs text-muted-foreground">
                    Set the user account to active or inactive.
                </p>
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
