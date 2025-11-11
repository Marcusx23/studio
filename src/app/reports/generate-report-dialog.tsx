'use client';
import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { DatePickerWithRange } from './date-picker-with-range';
import { useFirestore } from '@/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { subDays, format } from 'date-fns';

export function GenerateReportDialog({ open, onOpenChange, reportType, onReportGenerated }) {
    const firestore = useFirestore();
    const { toast } = useToast();
    const [dateRange, setDateRange] = useState({ from: subDays(new Date(), 29), to: new Date() });
    const [isLoading, setIsLoading] = useState(false);

    const handleGenerate = async () => {
        if (!firestore || !dateRange.from || !dateRange.to) {
            toast({ variant: 'destructive', title: 'Error', description: 'Please select a valid date range.' });
            return;
        }

        setIsLoading(true);

        try {
            const q = query(
                collection(firestore, 'consultations'),
                where('dateTime', '>=', dateRange.from),
                where('dateTime', '<=', dateRange.to)
            );

            const querySnapshot = await getDocs(q);
            const consultations = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            let summary = {};
            let records: any[] = consultations;

            if (reportType === 'Academic Group Health') {
                const groupedData = consultations.reduce((acc, c) => {
                    const details = c.clientDetails;
                    let groupKey = 'Other';

                    if (c.clientType === 'student' && details) {
                        const { schoolLevel, gradeLevel, strand, course } = details;
                        switch (schoolLevel) {
                            case 'College':
                                groupKey = `${course || 'N/A'} - ${gradeLevel || 'N/A'}`;
                                break;
                            case 'Senior High':
                                groupKey = `${strand || 'N/A'} - ${gradeLevel || 'N/A'}`;
                                break;
                            case 'Junior High':
                            case 'Elementary':
                                groupKey = `${schoolLevel} - ${gradeLevel || 'N/A'}`;
                                break;
                            default:
                                groupKey = schoolLevel || 'Unknown Student';
                        }
                    } else if (c.clientType === 'other' && details) {
                        groupKey = details.subCategory || 'Other';
                    }

                    if (!acc[groupKey]) {
                        acc[groupKey] = { consultations: 0, diagnoses: {} };
                    }
                    acc[groupKey].consultations++;
                    if(c.diagnosis) {
                        acc[groupKey].diagnoses[c.diagnosis] = (acc[groupKey].diagnoses[c.diagnosis] || 0) + 1;
                    }
                    return acc;
                }, {});

                records = Object.entries(groupedData).map(([group, data]: [string, any]) => ({
                    group,
                    totalConsultations: data.consultations,
                    topDiagnosis: Object.keys(data.diagnoses).length > 0
                        ? Object.keys(data.diagnoses).reduce((a, b) => data.diagnoses[a] > data.diagnoses[b] ? a : b)
                        : 'N/A',
                }));

                summary = {
                    totalGroups: Object.keys(groupedData).length,
                    totalConsultations: consultations.length,
                };
            } else if (reportType === 'Medicine Dispensation & Usage') {
                 const groupedData = consultations.reduce((acc, c) => {
                    if (!c.medicineGiven) return acc;

                    const details = c.clientDetails;
                    let groupKey = 'Other';

                     if (c.clientType === 'student' && details) {
                        const { schoolLevel, gradeLevel, strand, course } = details;
                        switch (schoolLevel) {
                            case 'College':
                                groupKey = `${course || 'N/A'} - ${gradeLevel || 'N/A'}`;
                                break;
                            case 'Senior High':
                                groupKey = `${strand || 'N/A'} - ${gradeLevel || 'N/A'}`;
                                break;
                            case 'Junior High':
                            case 'Elementary':
                                groupKey = `${schoolLevel} - ${gradeLevel || 'N/A'}`;
                                break;
                            default:
                                groupKey = schoolLevel || 'Unknown Student';
                        }
                    } else if (c.clientType === 'other' && details) {
                        groupKey = details.subCategory || 'Other';
                    }
                    
                    if (!acc[groupKey]) {
                        acc[groupKey] = {};
                    }
                    
                    const medicineName = c.medicineGiven.name;
                    const quantity = c.medicineGiven.quantity;

                    acc[groupKey][medicineName] = (acc[groupKey][medicineName] || 0) + quantity;

                    return acc;
                }, {});

                records = Object.entries(groupedData).flatMap(([group, medicines]: [string, any]) => 
                    Object.entries(medicines).map(([medicineName, quantity]: [string, any]) => ({
                        group,
                        medicineName,
                        quantity
                    }))
                );

                const medicineCounts = consultations.filter(c => c.medicineGiven).reduce((acc, c) => {
                    const name = c.medicineGiven.name;
                    acc[name] = (acc[name] || 0) + c.medicineGiven.quantity;
                    return acc;
                }, {});

                 summary = {
                    totalConsultations: consultations.length,
                    mostUsedMedicine: Object.keys(medicineCounts).length > 0 ? Object.keys(medicineCounts).reduce((a, b) => medicineCounts[a] > medicineCounts[b] ? a : b) : 'N/A',
                    totalDispensed: Object.values(medicineCounts).reduce((sum: number, count: any) => sum + count, 0),
                };

            } else if (reportType === 'Consultation Trends') {
                const dailyCounts = consultations.reduce((acc, c) => {
                    const date = format(c.dateTime.toDate(), 'yyyy-MM-dd');
                    acc[date] = (acc[date] || 0) + 1;
                    return acc;
                }, {});

                records = Object.entries(dailyCounts).map(([date, count]) => ({
                    date,
                    count
                })).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
                
                const totalConsultations = consultations.length;
                const totalDaysWithConsultations = Object.keys(dailyCounts).length;
                
                let busiestDay = { date: 'N/A', count: 0 };
                if (records.length > 0) {
                    const topDay = records.reduce((max, day) => day.count > max.count ? day : max, records[0]);
                    busiestDay = { date: format(new Date(topDay.date), 'PPP'), count: topDay.count };
                }

                summary = {
                    totalConsultations,
                    averagePerDay: totalDaysWithConsultations > 0 ? (totalConsultations / totalDaysWithConsultations).toFixed(2) : 0,
                    busiestDay: `${busiestDay.date} (${busiestDay.count} visits)`,
                };

            } else {
                 summary = {
                    totalConsultations: consultations.length,
                    mostCommonSymptom: 'N/A',
                    mostUsedMedicine: 'N/A',
                    referredToHospital: consultations.filter(c => c.referredToHospital).length
                };

                const symptomCounts = consultations.flatMap(c => c.symptoms || []).reduce((acc, symptom) => {
                    acc[symptom] = (acc[symptom] || 0) + 1;
                    return acc;
                }, {});

                if(Object.keys(symptomCounts).length > 0) {
                     summary.mostCommonSymptom = Object.keys(symptomCounts).reduce((a, b) => symptomCounts[a] > symptomCounts[b] ? a : b);
                }
            

                const medicineCounts = consultations.filter(c => c.medicineGiven).reduce((acc, c) => {
                    const name = c.medicineGiven.name;
                    acc[name] = (acc[name] || 0) + c.medicineGiven.quantity;
                    return acc;
                }, {});
                
                if(Object.keys(medicineCounts).length > 0) {
                     summary.mostUsedMedicine = Object.keys(medicineCounts).reduce((a, b) => medicineCounts[a] > medicineCounts[b] ? a : b);
                }
            }


            onReportGenerated({
                type: reportType,
                dateRange,
                records,
                summary,
            });

        } catch (error) {
            console.error("Error generating report:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not generate the report.' });
        } finally {
            setIsLoading(false);
        }
    };


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Generate Report</DialogTitle>
          <DialogDescription>
            {`Generate a ${reportType} for a specific time period.`}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
            <div className="grid items-center gap-2">
                <Label>Select Date Range</Label>
                <DatePickerWithRange
                    date={dateRange}
                    onDateChange={setDateRange}
                    className="w-full"
                />
            </div>
        </div>
        <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
                Cancel
            </Button>
            <Button type="button" onClick={handleGenerate} disabled={isLoading}>
                {isLoading ? 'Generating...' : 'Generate'}
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
