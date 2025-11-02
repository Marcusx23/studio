'use client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend } from 'recharts';
import { BarChart as BarChartIcon } from 'lucide-react';

const historicalData = [
  { name: 'Tension Headache', value: 66.7 },
  { name: 'Common Cold', value: 33.3 },
];

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))'];

const legendFormatter = (value, entry) => {
  const { payload } = entry;
  return `${value} (${payload.value}%)`;
};


export function HistoricalTrendsChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChartIcon className="h-5 w-5 text-primary" />
          Historical Trends
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4">
          Most frequent illnesses of all time.
        </p>
        <div className="w-full h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={historicalData}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={80}
                innerRadius={60}
                fill="#8884d8"
                dataKey="value"
              >
                {historicalData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
               <Legend 
                  wrapperStyle={{overflow: 'visible', whiteSpace: 'normal', wordWrap: 'break-word'}} 
                  iconSize={10} 
                  formatter={legendFormatter}
                />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
