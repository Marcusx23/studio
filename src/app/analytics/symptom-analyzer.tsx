'use client';
import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { BrainCircuit, AlertTriangle, Loader2 } from 'lucide-react';
import { analyzeSymptoms, type SymptomAnalysisInput, type SymptomAnalysisOutput } from '@/ai/flows/symptom-analyzer-flow';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export function SymptomAnalyzer() {
    const [symptoms, setSymptoms] = useState('');
    const [prediction, setPrediction] = useState<SymptomAnalysisOutput | null>(null);
    const [loading, setLoading] = useState(false);

    const handleAnalyze = async () => {
        if (!symptoms.trim()) return;
        setLoading(true);
        setPrediction(null);
        try {
            const input: SymptomAnalysisInput = { symptoms };
            const result = await analyzeSymptoms(input);
            setPrediction(result);
        } catch (error) {
            console.error("Error analyzing symptoms:", error);
            // Handling error state if needed
        }
        setLoading(false);
    };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BrainCircuit className="h-5 w-5 text-primary" />
          AI Symptom Analyzer
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Enter symptoms to get an AI-based prediction of possible conditions.
        </p>
        <Textarea
          placeholder="e.g., fever, cough, headache"
          value={symptoms}
          onChange={(e) => setSymptoms(e.target.value)}
        />
        {loading && (
             <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing possible diagnoses...</span>
            </div>
        )}
        {prediction?.possible_conditions && (
            <div className="space-y-6 pt-4">
                <div>
                     <h3 className="font-semibold mb-2">Possible Diagnoses</h3>
                     <div className="h-[250px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart
                                data={prediction.possible_conditions}
                                margin={{
                                    top: 5,
                                    right: 30,
                                    left: -10,
                                    bottom: 5,
                                }}
                                >
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="condition" />
                                <YAxis unit="%" />
                                <Tooltip
                                    content={({ active, payload, label }) => {
                                        if (active && payload && payload.length) {
                                            return (
                                            <div className="rounded-lg border bg-background p-2 shadow-sm">
                                                <div className="grid grid-cols-2 gap-2">
                                                <div className="flex flex-col">
                                                    <span className="text-[0.70rem] uppercase text-muted-foreground">
                                                    Condition
                                                    </span>
                                                    <span className="font-bold text-muted-foreground">
                                                    {label}
                                                    </span>
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-[0.70rem] uppercase text-muted-foreground">
                                                    Probability
                                                    </span>
                                                    <span className="font-bold">
                                                    {payload[0].value}%
                                                    </span>
                                                </div>
                                                </div>
                                            </div>
                                            )
                                        }
                                        return null
                                    }}
                                />
                                <Legend />
                                <Line type="monotone" dataKey="probability" stroke="hsl(var(--primary))" activeDot={{ r: 8 }} />
                            </LineChart>
                        </ResponsiveContainer>
                     </div>
                </div>

                <div className="flex items-start gap-2 text-xs text-muted-foreground border-l-2 border-amber-500 pl-3">
                     <AlertTriangle className="h-4 w-4 mt-0.5 text-amber-500 flex-shrink-0" />
                     <p>
                        This is an AI-generated prediction and is not a substitute for professional medical advice. Always consult with a qualified healthcare provider for any medical concerns.
                     </p>
                </div>
            </div>
        )}
      </CardContent>
      <CardFooter>
        <Button onClick={handleAnalyze} disabled={loading || !symptoms.trim()}>
          {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Analyzing...</> : 'Analyze Symptoms'}
        </Button>
      </CardFooter>
    </Card>
  );
}
