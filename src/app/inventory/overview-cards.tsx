'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { AlertTriangle, TrendingDown, PackageCheck } from 'lucide-react';

export function OverviewCards() {
  return (
    <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-3">
      <Card className="border-l-4 border-red-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Nearly Expired</CardTitle>
          <AlertTriangle className="h-4 w-4 text-red-500" />
        </CardHeader>
        <CardContent>
          <div className="text-lg font-bold">Loratadine</div>
          <p className="text-xs text-muted-foreground">Expires: 11/15/2025</p>
        </CardContent>
      </Card>
      <Card className="border-l-4 border-orange-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Running Out of Stock</CardTitle>
          <TrendingDown className="h-4 w-4 text-orange-500" />
        </CardHeader>
        <CardContent>
          <div className="text-lg font-bold">Ibuprofen</div>
          <p className="text-xs text-muted-foreground">8 left</p>
        </CardContent>
      </Card>
      <Card className="border-l-4 border-green-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Well-Stocked</CardTitle>
          <PackageCheck className="h-4 w-4 text-green-500" />
        </CardHeader>
        <CardContent>
           <div className="text-sm font-medium">
             <p>Antacid (120 in stock)</p>
             <p>Paracetamol (95 in stock)</p>
             <p>Loratadine (50 in stock)</p>
           </div>
        </CardContent>
      </Card>
    </div>
  );
}
