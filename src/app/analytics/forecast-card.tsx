'use client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useState, useEffect } from 'react';
import { illnessForecast } from '@/ai/flows/illness-forecast-flow';

const initialForecasts = [
    "Common Cold",
    "Gastroenteritis",
    "Hand, Foot, and Mouth Disease"
];

export function ForecastCard() {
  const [forecast, setForecast] = useState<string[]>(initialForecasts);
  const [loading, setLoading] = useState(false);

  // We can uncomment this if we want to call the AI on load.
  // useEffect(() => {
  //   const getForecast = async () => {
  //     setLoading(true);
  //     try {
  //       const result = await illnessForecast();
  //       setForecast(result.predicted_illnesses);
  //     } catch (e) {
  //       console.error(e);
  //       // Keep initial forecast on error
  //     }
  //     setLoading(false);
  //   };
  //   getForecast();
  // }, []);


  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          Next Month Forecast
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4">
          AI-powered prediction of illnesses that may rise next month.
        </p>
        <div className="flex flex-wrap gap-2">
            {loading ? <p className="text-sm text-muted-foreground">Loading forecast...</p> : 
                forecast.map((illness, index) => (
                    <Badge key={index} variant="secondary">{illness}</Badge>
                ))
            }
        </div>
      </CardContent>
    </Card>
  );
}
