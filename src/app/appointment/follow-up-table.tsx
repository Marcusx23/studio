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
        return query(
            collection(firestore, 'consultations'), 
            orderBy('clientId'), 
            orderBy('dateTime', 'desc')
        );
    }, [firestore]);

    const { data: consultationData, isLoading } = useCollection(consultationsQuery);

    const followUpList = useMemo(() => {
        if (!consultationData) return [];

        const clients: { [key: string]: any[] } = {};
        consultationData.forEach(c => {
            if (!clients[c.clientId]) {
                clients[c.clientId] = [];
            }
            clients[c.clientId].push(c);
        });

        const followUps: any[] = [];

        for (const clientId in clients) {
            const clientConsultations = clients[clientId];
            if (clientConsultations.length < 2) continue;

            let consecutiveCount = 1;
            let previousConsultation = clientConsultations[0];

            for (let i = 1; i < clientConsultations.length; i++) {
                const currentConsultation = clientConsultations[i];
                
                // Stringify symptoms array for consistent comparison
                const currentSymptoms = JSON.stringify(currentConsultation.symptoms?.sort());
                const previousSymptoms = JSON.stringify(previousConsultation.symptoms?.sort());

                if (
                    currentConsultation.diagnosis === previousConsultation.diagnosis &&
                    currentSymptoms === previousSymptoms
                ) {
                    consecutiveCount++;
                } else {
                    // Reset if the streak is broken
                    if (consecutiveCount >= 2) {
                         // End of a streak of 2 or more, push the previous one
                        followUps.push({
                            ...previousConsultation,
                            consecutiveCount: consecutiveCount,
                        });
                    }
                    consecutiveCount = 1;
                }
                previousConsultation = currentConsultation;
            }
            
            // Check for a streak at the very end of the list
            if (consecutiveCount >= 2) {
                 followUps.push({
                    ...previousConsultation,
                    consecutiveCount: consecutiveCount,
                });
            }
        }

        // Since we might add the same client multiple times if they have multiple streaks,
        // we should probably deduplicate, keeping the highest streak count
        const uniqueFollowUps = new Map();
        followUps.forEach(f => {
            const existing = uniqueFollowUps.get(f.clientId);
            if (!existing || f.consecutiveCount > existing.consecutiveCount) {
                uniqueFollowUps.set(f.clientId, f);
            }
        });


        return Array.from(uniqueFollowUps.values());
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