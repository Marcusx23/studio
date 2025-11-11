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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFirestore, useCollection, useMemoFirebase, useUserProfile, useUser } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { ViewConsultationDialog } from '../consultation/view-consultation-dialog';

export function DraftConsultationsCard() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { userProfile } = useUserProfile();
  const [isViewOpen, setViewOpen] = useState(false);
  const [selectedConsultation, setSelectedConsultation] = useState(null);

  const draftConsultationsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'consultations'), where('status', '==', 'draft'));
  }, [firestore, user]);

  const { data: draftConsultations, isLoading } = useCollection(draftConsultationsQuery);

  // We need all consultations for the history tab in the view dialog
  const allConsultationsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'consultations');
  }, [firestore, user]);
  const { data: allConsultationsData } = useCollection(allConsultationsQuery);

  const handleViewConsultation = (consultation) => {
    setSelectedConsultation(consultation);
    setViewOpen(true);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Draft Consultations</CardTitle>
          <CardDescription>Consultations awaiting review and approval.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client Name</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Diagnosis</TableHead>
                <TableHead>Created By</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading &&
                Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={5}>
                      <Skeleton className="h-6" />
                    </TableCell>
                  </TableRow>
                ))}
              {draftConsultations?.length === 0 && !isLoading && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No draft consultations found.
                  </TableCell>
                </TableRow>
              )}
              {draftConsultations?.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>{c.clientName}</TableCell>
                  <TableCell>{c.dateTime ? format(c.dateTime.toDate(), 'PP') : 'N/A'}</TableCell>
                  <TableCell>{c.diagnosis}</TableCell>
                  <TableCell>{c.createdBy}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => handleViewConsultation(c)}>
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {selectedConsultation && (
        <ViewConsultationDialog
          open={isViewOpen}
          onOpenChange={setViewOpen}
          consultation={selectedConsultation}
          totalConsultations={
            allConsultationsData?.filter((c) => c.clientId === selectedConsultation.clientId)
              .length || 0
          }
          allConsultations={allConsultationsData || []}
          currentUserProfile={userProfile}
        />
      )}
    </>
  );
}
