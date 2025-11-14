'use client';
import { useState, useMemo, useEffect } from 'react';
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
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, orderBy, where, getDocs } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, PlusCircle } from 'lucide-react';

export function FollowUpTable({ onNewAppointment }) {
    const firestore = useFirestore();
    const { user, isUserLoading: isUserLoadingAuth } = useUser();
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    const [consultationData, setConsultationData] = useState<any[]>([]);
    const [appointmentData, setAppointmentData] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!firestore || !user) return;

        const fetchData = async () => {
            setIsLoading(true);
            try {
                const consultationsQuery = query(collection(firestore, 'consultations'), orderBy('dateTime', 'desc'));
                const appointmentsQuery = query(collection(firestore, 'appointments'));

                const [consultationsSnapshot, appointmentsSnapshot] = await Promise.all([
                    getDocs(consultationsQuery),
                    getDocs(appointmentsQuery)
                ]);

                setConsultationData(consultationsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                setAppointmentData(appointmentsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            } catch (error) {
                console.error("Error fetching follow-up data:", error);
            }
            setIsLoading(false);
        };

        fetchData();
    }, [firestore, user]);


    const followUpList = useMemo(() => {
        if (!consultationData || !appointmentData) return [];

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
        
        const scheduledOrCompletedAppointmentClientIds = new Set(
            appointmentData.filter(a => a.status === 'completed' || a.status === 'scheduled').map(a => a.clientId)
        );

        return followUps.filter(followUp => !scheduledOrCompletedAppointmentClientIds.has(followUp.clientId));

    }, [consultationData, appointmentData]);

    const paginatedFollowUps = useMemo(() => {
      const startIndex = (currentPage - 1) * itemsPerPage;
      return followUpList.slice(startIndex, startIndex + itemsPerPage);
    }, [followUpList, currentPage, itemsPerPage]);

    const totalPages = Math.ceil(followUpList.length / itemsPerPage);

    const handleNextPage = () => {
        if (currentPage < totalPages) {
            setCurrentPage(currentPage + 1);
        }
    };

    const handlePreviousPage = () => {
        if (currentPage > 1) {
            setCurrentPage(currentPage - 1);
        }
    };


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
            {!isLoading && paginatedFollowUps.length === 0 && (
                <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                        No clients currently require a follow-up.
                    </TableCell>
                </TableRow>
            )}
            {!isLoading && paginatedFollowUps.map((item) => (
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
      <CardFooter>
          <div className="text-xs text-muted-foreground">
            Showing{' '}
            <strong>
                {paginatedFollowUps.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}–
                {Math.min(currentPage * itemsPerPage, followUpList.length)}
            </strong>{' '}
            of <strong>{followUpList.length}</strong> clients
          </div>
          <div className="ml-auto">
            <Button variant="outline" size="sm" onClick={handlePreviousPage} disabled={currentPage === 1}>Previous</Button>
            <Button variant="outline" size="sm" className="ml-2" onClick={handleNextPage} disabled={currentPage === totalPages}>Next</Button>
          </div>
      </CardFooter>
    </Card>
  );
}
