'use client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { List } from 'lucide-react';

const monthlyTrendsData = [
  { illness: 'Common Cold', count: 1 },
  { illness: 'Tension Headache', count: 1 },
];

export function MonthlyTrends() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <List className="h-5 w-5 text-primary" />
          Monthly Trends
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4">
          Most common illnesses for the current month.
        </p>
        <ul className="space-y-2">
          {monthlyTrendsData.map((item, index) => (
            <li key={index} className="flex justify-between items-center text-sm">
              <span>{item.illness}</span>
              <span className="font-semibold">{item.count} case{item.count > 1 ? 's' : ''}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
