'use client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { format } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';
import { HeartPulse } from 'lucide-react';

const AcademicGroupHealthReport = ({ records }) => (
    <Table>
        <TableHeader>
            <TableRow>
                <TableHead>Academic Group</TableHead>
                <TableHead>Total Consultations</TableHead>
                <TableHead>Top Diagnosis</TableHead>
            </TableRow>
        </TableHeader>
        <TableBody>
            {records.map((record, index) => (
                <TableRow key={index}>
                    <TableCell>{record.group}</TableCell>
                    <TableCell>{record.totalConsultations}</TableCell>
                    <TableCell>{record.topDiagnosis}</TableCell>
                </TableRow>
            ))}
        </TableBody>
    </Table>
);


const DefaultReport = ({ records }) => (
     <Table>
        <TableHeader>
            <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Client Name</TableHead>
                <TableHead>Section</TableHead>
                <TableHead>Symptoms</TableHead>
                <TableHead>Diagnosis</TableHead>
                <TableHead>Medicine</TableHead>
                <TableHead>Quantity</TableHead>
            </TableRow>
        </TableHeader>
        <TableBody>
            {records.map((record) => (
            <TableRow key={record.id}>
                <TableCell>{format(record.dateTime.toDate(), 'PP')}</TableCell>
                <TableCell>{record.clientName}</TableCell>
                <TableCell>{record.clientDetails?.gradeLevel || record.clientDetails?.subCategory}</TableCell>
                <TableCell>{record.symptoms?.join(', ')}</TableCell>
                <TableCell>{record.diagnosis}</TableCell>
                <TableCell>{record.medicineGiven?.name || 'N/A'}</TableCell>
                <TableCell>{record.medicineGiven?.quantity || 'N/A'}</TableCell>
            </TableRow>
            ))}
        </TableBody>
    </Table>
);

const ReportContent = ({ reportData }) => {
    switch (reportData.type) {
        case 'Academic Group Health':
            return <AcademicGroupHealthReport records={reportData.records} />;
        default:
            return <DefaultReport records={reportData.records} />;
    }
}


export function ViewReportDialog({ open, onOpenChange, reportData }) {
  if (!reportData) return null;

  const handlePrint = () => {
    window.print();
  };

  const isAcademicReport = reportData.type === 'Academic Group Health';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl print:max-w-full print:border-0 print:shadow-none">
        <div id="print-content" className="space-y-6">
            <DialogHeader className="print:hidden">
              <DialogTitle>Generated Report: {reportData.type}</DialogTitle>
              <DialogDescription>
                Report from {format(reportData.dateRange.from, 'PPP')} to {format(reportData.dateRange.to, 'PPP')}.
              </DialogDescription>
            </DialogHeader>

            {/* Header for printing */}
             <div className="hidden print:block text-center space-y-2 mb-8">
                <div className="flex items-center justify-center gap-2">
                    <HeartPulse className="h-8 w-8 text-primary" />
                    <h1 className="text-2xl font-bold">MediPredict Clinic Report</h1>
                </div>
                <h2 className="text-lg font-medium">{reportData.type}</h2>
                <p className="text-sm text-muted-foreground">
                    Date Range: {format(reportData.dateRange.from, 'PPP')} - {format(reportData.dateRange.to, 'PPP')}
                </p>
             </div>

            <div className={`grid ${isAcademicReport ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'} gap-4 text-center`}>
                {isAcademicReport ? (
                    <>
                         <Card>
                            <CardHeader><CardTitle>{reportData.summary.totalGroups}</CardTitle></CardHeader>
                            <CardContent><p className="text-sm text-muted-foreground">Total Groups</p></CardContent>
                        </Card>
                         <Card>
                            <CardHeader><CardTitle>{reportData.summary.totalConsultations}</CardTitle></CardHeader>
                            <CardContent><p className="text-sm text-muted-foreground">Total Consultations</p></CardContent>
                        </Card>
                    </>
                ) : (
                    <>
                        <Card>
                            <CardHeader><CardTitle>{reportData.summary.totalConsultations}</CardTitle></CardHeader>
                            <CardContent><p className="text-sm text-muted-foreground">Total Consultations</p></CardContent>
                        </Card>
                        <Card>
                            <CardHeader><CardTitle>{reportData.summary.mostCommonSymptom}</CardTitle></CardHeader>
                            <CardContent><p className="text-sm text-muted-foreground">Most Common Symptom</p></CardContent>
                        </Card>
                        <Card>
                            <CardHeader><CardTitle>{reportData.summary.mostUsedMedicine}</CardTitle></CardHeader>
                            <CardContent><p className="text-sm text-muted-foreground">Most Used Medicine</p></CardContent>
                        </Card>
                        <Card>
                            <CardHeader><CardTitle>{reportData.summary.referredToHospital}</CardTitle></CardHeader>
                            <CardContent><p className="text-sm text-muted-foreground">Referred to Hospital</p></CardContent>
                        </Card>
                    </>
                )}
            </div>
            
            <ScrollArea className="h-[40vh] border rounded-md">
                <ReportContent reportData={reportData} />
            </ScrollArea>
        </div>
        <DialogFooter className="print:hidden">
          <Button type="button" variant="outline" onClick={handlePrint}>Print Report</Button>
          <Button type="button" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
