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
        // Simplified query to order only by dateTime
        return query(
            collection(firestore, 'consultations'),
            orderBy('dateTime', 'desc')
        );
    }, [firestore]);

    const { data: consultationData, isLoading } = useCollection(consultationsQuery);

    const followUpList = useMemo(() => {
        if (!consultationData) return [];

        const clients: { [key: string]: any[] } = {};
        // The data is already sorted by date desc, so we can process it directly.
        consultationData.forEach(c => {
            if (!clients[c.clientId]) {
                clients[c.clientId] = [];
            }
            // Add to the end to maintain descending order (most recent first)
            clients[c.clientId].push(c);
        });

        const followUps: any[] = [];
        const flaggedClientIds = new Set<string>();

        for (const clientId in clients) {
            if (flaggedClientIds.has(clientId)) continue;

            const clientConsultations = clients[clientId];
            if (clientConsultations.length < 2) continue;
            
            // Because we're sorted by date desc, we can iterate forwards.
            for (let i = 0; i < clientConsultations.length - 1; i++) {
                const currentConsultation = clientConsultations[i];
                const previousConsultation = clientConsultations[i + 1];

                const currentSymptoms = currentConsultation.symptoms?.slice().sort() || [];
                const previousSymptoms = previousConsultation.symptoms?.slice().sort() || [];

                const areSymptomsSame = currentSymptoms.length === previousSymptoms.length &&
                                        currentSymptoms.every((value, index) => value === previousSymptoms[index]);

                if (currentConsultation.diagnosis === previousConsultation.diagnosis && areSymptomsSame) {
                    followUps.push({
                        ...currentConsultation,
                        consecutiveCount: 2, // We can enhance this later to count more than 2
                    });
                    flaggedClientIds.add(clientId); // Flag client to avoid duplicate entries
                    break; // Move to the next client once a match is found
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
