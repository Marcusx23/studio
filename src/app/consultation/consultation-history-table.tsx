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
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useEffect } from 'react';

export function ConsultationHistoryTable() {
  const firestore = useFirestore();
  const { user } = useUser();
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [consultationData, setConsultationData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!firestore || !user) return;
    
    setIsLoading(true);
    const consultationsQuery = query(collection(firestore, 'consultations'), orderBy('dateTime', 'desc'));
    
    getDocs(consultationsQuery).then(snapshot => {
        setConsultationData(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setIsLoading(false);
    }).catch(error => {
        console.error("Error fetching consultation history:", error);
        setIsLoading(false);
    });

  }, [firestore, user]);


  const paginatedData = useMemo(() => {
    if (!consultationData) return [];
    const startIndex = (currentPage - 1) * itemsPerPage;
    return consultationData.slice(startIndex, startIndex + itemsPerPage);
  }, [consultationData, currentPage]);

  const totalPages = useMemo(() => {
    if (!consultationData) return 1;
    return Math.ceil(consultationData.length / itemsPerPage);
  }, [consultationData]);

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
        <CardTitle>Recent Consultation History</CardTitle>
        <CardDescription>A complete log of all past consultations.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Client Name</TableHead>
              <TableHead>Diagnosis</TableHead>
              <TableHead>Medicine Given</TableHead>
              <TableHead>Attending</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={5}>
                    <Skeleton className="h-8" />
                  </TableCell>
                </TableRow>
              ))}
            {!isLoading && paginatedData?.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground">
                  No consultation history found.
                </TableCell>
              </TableRow>
            )}
            {!isLoading &&
              paginatedData?.map((consultation) => (
                <TableRow key={consultation.id}>
                  <TableCell>
                    {consultation.dateTime
                      ? new Date(consultation.dateTime.seconds * 1000).toLocaleString()
                      : 'N/A'}
                  </TableCell>
                  <TableCell>{consultation.clientName}</TableCell>
                  <TableCell>{consultation.diagnosis}</TableCell>
                  <TableCell>{consultation.medicineGiven?.name || 'None'}</TableCell>
                  <TableCell>{consultation.createdBy}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </CardContent>
      <CardFooter>
        <div className="text-xs text-muted-foreground">
          Showing{' '}
          <strong>
            {paginatedData.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}–
            {Math.min(currentPage * itemsPerPage, consultationData?.length || 0)}
          </strong>{' '}
          of <strong>{consultationData?.length || 0}</strong> consultations
        </div>
        <div className="ml-auto">
          <Button variant="outline" size="sm" onClick={handlePreviousPage} disabled={currentPage === 1}>
            Previous
          </Button>
          <Button variant="outline" size="sm" className="ml-2" onClick={handleNextPage} disabled={currentPage === totalPages}>
            Next
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
