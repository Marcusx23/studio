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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { AlertCircle } from 'lucide-react';

export function FollowUpTable() {
    const firestore = useFirestore();

    const consultationsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        // This query is more efficient for grouping by client first.
        return query(
            collection(firestore, 'consultations'),
            orderBy('clientId'), 
            orderBy('dateTime', 'desc')
        );
    }, [firestore]);

    const { data: consultationData, isLoading } = useCollection(consultationsQuery);

    const followUpList = useMemo(() => {
        if (!consultationData || consultationData.length < 2) return [];

        const followUps: any[] = [];
        // The data is pre-sorted by clientId, then by date descending.
        // We can iterate through it and compare adjacent records.
        for (let i = 0; i < consultationData.length - 1; i++) {
            const currentConsultation = consultationData[i];
            const nextConsultation = consultationData[i + 1];

            // Check if they are for the same client
            if (currentConsultation.clientId === nextConsultation.clientId) {
                const currentSymptoms = JSON.stringify(currentConsultation.symptoms?.sort());
                const previousSymptoms = JSON.stringify(nextConsultation.symptoms?.sort());

                // Check for same diagnosis and symptoms
                if (currentConsultation.diagnosis === nextConsultation.diagnosis && currentSymptoms === previousSymptoms) {
                    
                    // Check if this client is already in the follow-up list to avoid duplicates
                    if (!followUps.some(f => f.clientId === currentConsultation.clientId)) {
                        followUps.push({
                            ...currentConsultation, // Push the most recent of the two
                            consecutiveCount: 2, // We've found at least 2 consecutive
                        });
                    }
                }
            }
        }

        return followUps;
    }, [consultationData]);


  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-destructive" />
            Follow-Up Priority
        </CardTitle>
        <CardDescription>
          Clients with two or more consecutive consultations for the same issue.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client Name</TableHead>
              <TableHead>Recurring Diagnosis</TableHead>
              <TableHead>Last Visit</TableHead>
              <TableHead>Consecutive Visits</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              Array.from({ length: 3 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={4}>
                    <Skeleton className="h-8" />
                  </TableCell>
                </TableRow>
              ))
            )}
            {!isLoading && followUpList.length === 0 && (
                <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                        No clients currently require a follow-up.
                    </TableCell>
                </TableRow>
            )}
            {!isLoading && followUpList.map((item) => (
              <TableRow key={item.id} className="bg-destructive/5 hover:bg-destructive/10">
                <TableCell className="font-medium">{item.clientName}</TableCell>
                <TableCell>{item.diagnosis}</TableCell>
                <TableCell>
                  {item.dateTime ? new Date(item.dateTime.seconds * 1000).toLocaleDateString() : 'N/A'}
                </TableCell>
                <TableCell>
                  <Badge variant="destructive">{item.consecutiveCount}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
