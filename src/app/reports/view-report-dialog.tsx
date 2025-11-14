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

const MedicineDispensationReport = ({ records }) => (
    <Table>
        <TableHeader>
            <TableRow>
                <TableHead>Academic Group</TableHead>
                <TableHead>Medicine</TableHead>
                <TableHead>Quantity Dispensed</TableHead>
            </TableRow>
        </TableHeader>
        <TableBody>
            {records.map((record, index) => (
                <TableRow key={index}>
                    <TableCell>{record.group}</TableCell>
                    <TableCell>{record.medicineName}</TableCell>
                    <TableCell>{record.quantity}</TableCell>
                </TableRow>
            ))}
        </TableBody>
    </Table>
);

const ConsultationTrendsReport = ({ records }) => (
    <Table>
        <TableHeader>
            <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Number of Consultations</TableHead>
            </TableRow>
        </TableHeader>
        <TableBody>
            {records.map((record, index) => (
                <TableRow key={index}>
                    <TableCell>{format(new Date(record.date), 'PPP')}</TableCell>
                    <TableCell>{record.count}</TableCell>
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
                <TableCell>{record.dateTime.toDate ? format(record.dateTime.toDate(), 'PP') : 'N/A'}</TableCell>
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
        case 'Medicine Dispensation & Usage':
            return <MedicineDispensationReport records={reportData.records} />;
        case 'Consultation Trends':
            return <ConsultationTrendsReport records={reportData.records} />;
        default:
            return <DefaultReport records={reportData.records} />;
    }
}


export function ViewReportDialog({ open, onOpenChange, reportData }) {
  if (!reportData) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const { records, type } = reportData;
    if (!records || records.length === 0) return;

    let headers: string[] = [];
    let data: any[][] = [];
    const fileName = `${type.replace(/\s+/g, '_')}_Report.csv`;

    switch (type) {
        case 'Academic Group Health':
            headers = ['Academic Group', 'Total Consultations', 'Top Diagnosis'];
            data = records.map(r => [r.group, r.totalConsultations, r.topDiagnosis]);
            break;
        case 'Medicine Dispensation & Usage':
            headers = ['Academic Group', 'Medicine', 'Quantity Dispensed'];
            data = records.map(r => [r.group, r.medicineName, r.quantity]);
            break;
        case 'Consultation Trends':
            headers = ['Date', 'Number of Consultations'];
            data = records.map(r => [format(new Date(r.date), 'yyyy-MM-dd'), r.count]);
            break;
        default: // Clinic Activity Log
            headers = ['Date', 'Client Name', 'Section', 'Symptoms', 'Diagnosis', 'Medicine', 'Quantity'];
            data = records.map(r => [
                r.dateTime.toDate ? format(r.dateTime.toDate(), 'yyyy-MM-dd HH:mm') : 'N/A',
                r.clientName,
                r.clientDetails?.gradeLevel || r.clientDetails?.subCategory,
                `"${r.symptoms?.join(', ')}"`,
                r.diagnosis,
                r.medicineGiven?.name || 'N/A',
                r.medicineGiven?.quantity || 'N/A'
            ]);
            break;
    }

    const csvContent = "data:text/csv;charset=utf-8," 
        + [headers.join(','), ...data.map(e => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  const isAcademicReport = reportData.type === 'Academic Group Health';
  const isMedicineReport = reportData.type === 'Medicine Dispensation & Usage';
  const isTrendsReport = reportData.type === 'Consultation Trends';

  const renderSummaryCards = () => {
    if (isAcademicReport) {
        return (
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
        )
    }
     if (isMedicineReport) {
        return (
            <>
                <Card>
                    <CardHeader><CardTitle>{reportData.summary.totalDispensed}</CardTitle></CardHeader>
                    <CardContent><p className="text-sm text-muted-foreground">Total Items Dispensed</p></CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>{reportData.summary.mostUsedMedicine}</CardTitle></CardHeader>
                    <CardContent><p className="text-sm text-muted-foreground">Most Used Medicine</p></CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle>{reportData.summary.totalConsultations}</CardTitle></CardHeader>
                    <CardContent><p className="text-sm text-muted-foreground">Total Consultations</p></CardContent>
                </Card>
            </>
        )
    }
    if (isTrendsReport) {
        return (
            <>
                <Card>
                    <CardHeader><CardTitle>{reportData.summary.totalConsultations}</CardTitle></CardHeader>
                    <CardContent><p className="text-sm text-muted-foreground">Total Consultations</p></CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>{reportData.summary.averagePerDay}</CardTitle></CardHeader>
                    <CardContent><p className="text-sm text-muted-foreground">Average per Day</p></CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>{reportData.summary.busiestDay}</CardTitle></CardHeader>
                    <CardContent><p className="text-sm text-muted-foreground">Busiest Day</p></CardContent>
                </Card>
            </>
        )
    }


    return (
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
    )
  }

  const gridCols = isAcademicReport ? 'grid-cols-2' : (isMedicineReport || isTrendsReport) ? 'grid-cols-3' : 'grid-cols-2 lg:grid-cols-4';


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-6xl print:max-w-full print:border-0 print:shadow-none print:sm:max-w-full">
        <div id="print-content" className="space-y-6">
            <DialogHeader className="print-hidden">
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

            <div className={`grid ${gridCols} gap-4 text-center`}>
                {renderSummaryCards()}
            </div>
            
            <ScrollArea className="h-[40vh] border rounded-md print:h-auto print:overflow-visible print:border-0">
                <ReportContent reportData={reportData} />
            </ScrollArea>
        </div>
        <DialogFooter className="print-hidden">
          <Button type="button" variant="outline" onClick={handleExportCSV}>Export to CSV</Button>
          <Button type="button" variant="outline" onClick={handlePrint}>Print/Export PDF</Button>
          <Button type="button" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
