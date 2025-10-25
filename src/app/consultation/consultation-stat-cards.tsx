'use client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Stethoscope } from 'lucide-react';

const StatCard = ({ title, value }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
         <Stethoscope className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
      </CardContent>
    </Card>
);


export function ConsultationStatCards() {
  return (
    <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-3">
        <StatCard title="Total Consultations Today" value="2" />
        <StatCard title="Total Consultations This Week" value="2" />
        <StatCard title="Total Consultations This Month" value="2" />
    </div>
  );
}
