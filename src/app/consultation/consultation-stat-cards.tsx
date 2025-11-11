'use client';
import { useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Activity, CalendarDays, Calendar } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection } from 'firebase/firestore';
import { startOfDay, startOfWeek, startOfMonth } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';

const StatCard = ({ title, value, isLoading, icon: Icon, colorClass, iconColorClass }) => (
    <Card className={`border-l-4 ${colorClass} group`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
         <Icon className={`h-4 w-4 ${iconColorClass} transition-transform group-hover:scale-125`} />
      </CardHeader>
      <CardContent>
        {isLoading ? (
            <Skeleton className="h-8 w-12" />
        ) : (
            <div className="text-2xl font-bold">{value}</div>
        )}
      </CardContent>
    </Card>
);


export function ConsultationStatCards() {
    const firestore = useFirestore();
    const { user } = useUser();

    const consultationsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return collection(firestore, 'consultations');
    }, [firestore, user]);

    const { data: consultationData, isLoading } = useCollection(consultationsQuery);

    const stats = useMemo(() => {
        const now = new Date();
        const todayStart = startOfDay(now);
        const weekStart = startOfWeek(now);
        const monthStart = startOfMonth(now);
        
        let todayCount = 0;
        let weekCount = 0;
        let monthCount = 0;

        if (consultationData) {
            consultationData.forEach(consultation => {
                const consultationDate = consultation.dateTime?.toDate();
                if (consultationDate) {
                    if (consultationDate >= monthStart) {
                        monthCount++;
                         if (consultationDate >= weekStart) {
                            weekCount++;
                            if (consultationDate >= todayStart) {
                                todayCount++;
                            }
                        }
                    }
                }
            });
        }
        
        return { todayCount, weekCount, monthCount };
    }, [consultationData]);


  return (
    <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-3">
        <StatCard 
            title="Total Consultations Today" 
            value={stats.todayCount} 
            isLoading={isLoading} 
            icon={Activity}
            colorClass="border-primary"
            iconColorClass="text-primary"
        />
        <StatCard 
            title="Total Consultations This Week" 
            value={stats.weekCount} 
            isLoading={isLoading} 
            icon={CalendarDays}
            colorClass="border-yellow-500"
            iconColorClass="text-yellow-500"
        />
        <StatCard 
            title="Total Consultations This Month" 
            value={stats.monthCount} 
            isLoading={isLoading} 
            icon={Calendar}
            colorClass="border-blue-500"
            iconColorClass="text-blue-500"
        />
    </div>
  );
}
