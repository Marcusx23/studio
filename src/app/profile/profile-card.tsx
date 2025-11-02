'use client';
import { useRef, useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useUserProfile, useAuth, useStorage } from '@/firebase';
import { Camera, Eye, EyeOff, Loader2 } from 'lucide-react';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { updateProfile, updatePassword } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';

export function ProfileCard() {
  const { user, userProfile, isProfileLoading } = useUserProfile();
  const auth = useAuth();
  const storage = useStorage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (userProfile?.name) {
      setDisplayName(userProfile.name);
    } else if (user?.displayName){
      setDisplayName(user.displayName);
    }
  }, [userProfile, user]);

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    setIsUploading(true);
    try {
      const storageRef = ref(storage, `profile-pictures/${user.uid}`);
      await uploadBytes(storageRef, file);
      const photoURL = await getDownloadURL(storageRef);

      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { photoURL });
        // Force a reload of the user to get the new photoURL
        await auth.currentUser.reload();
      }

      toast({
        title: 'Success',
        description: 'Profile picture updated successfully.',
      });
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to upload profile picture.',
      });
    } finally {
        setIsUploading(false);
    }
  };

  const handleSaveChanges = async () => {
      if (!auth.currentUser) return;
      setIsSaving(true);
      try {
          if (displayName !== (userProfile?.name || auth.currentUser.displayName)) {
            await updateProfile(auth.currentUser, { displayName });
          }

          if (newPassword) {
              if (newPassword !== confirmPassword) {
                  throw new Error("Passwords do not match.");
              }
              if(newPassword.length < 6) {
                  throw new Error("Password must be at least 6 characters long.");
              }
              await updatePassword(auth.currentUser, newPassword);
              setNewPassword('');
              setConfirmPassword('');
          }

          toast({
              title: 'Success',
              description: 'Your profile has been updated.'
          });
      } catch (error: any) {
          console.error("Error updating profile:", error);
           toast({
              variant: 'destructive',
              title: 'Error',
              description: error.message || 'Could not update your profile.',
          });
      } finally {
          setIsSaving(false);
      }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Personal Information</CardTitle>
        <CardDescription>View and edit your personal details.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center gap-6">
          <div className="relative">
            <Avatar className="h-24 w-24 cursor-pointer" onClick={handleAvatarClick}>
              <AvatarImage src={user?.photoURL ?? undefined} />
              <AvatarFallback className="text-3xl">
                {isProfileLoading ? <Loader2 className="h-8 w-8 animate-spin" /> : (displayName?.charAt(0) ?? user?.email?.charAt(0))}
              </AvatarFallback>
            </Avatar>
            <div 
                className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-2 cursor-pointer hover:bg-primary/90"
                onClick={handleAvatarClick}
            >
                {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            </div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept="image/png, image/jpeg"
              disabled={isUploading}
            />
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold">{displayName || user?.displayName || 'No name'}</h2>
            <p className="text-muted-foreground">{user?.email}</p>
          </div>
        </div>

        <div className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input id="name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </div>
             <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" defaultValue={user?.email ?? ''} disabled />
            </div>
             <div className="space-y-4 pt-4 border-t">
                <h3 className="text-lg font-medium">Change Password</h3>
                 <div className="space-y-2 relative">
                    <Label htmlFor="new-password">New Password</Label>
                    <Input id="new-password" type={showPassword ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Enter new password" />
                    <Button variant="ghost" size="icon" className="absolute right-1 top-7 h-7 w-7" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirm New Password</Label>
                    <Input id="confirm-password" type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm new password" />
                </div>
            </div>
        </div>
        <Button onClick={handleSaveChanges} disabled={isSaving || isUploading}>
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {isSaving ? 'Saving...' : 'Save Changes'}
        </Button>
      </CardContent>
    </Card>
  );
}
