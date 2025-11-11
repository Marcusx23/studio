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
import { AlertCircle, PlusCircle } from 'lucide-react';

export function FollowUpTable({ onNewAppointment }) {
    const firestore = useFirestore();

    const consultationsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(
            collection(firestore, 'consultations'),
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
        const flaggedClientIds = new Set<string>();

        for (const clientId in clients) {
            if (flaggedClientIds.has(clientId)) continue;

            const clientConsultations = clients[clientId];
            if (clientConsultations.length < 2) continue;
            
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
                        consecutiveCount: 2,
                    });
                    flaggedClientIds.add(clientId);
                    break;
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
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              Array.from({ length: 3 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={5}>
                    <Skeleton className="h-8" />
                  </TableCell>
                </TableRow>
              ))
            )}
            {!isLoading && followUpList.length === 0 && (
                <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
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
                <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => onNewAppointment(item)}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Set Appointment
                    </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
