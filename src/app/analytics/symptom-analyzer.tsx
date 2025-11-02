'use client';
import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { BrainCircuit, AlertTriangle, Loader2 } from 'lucide-react';
import { analyzeSymptoms, type SymptomAnalysisInput, type SymptomAnalysisOutput } from '@/ai/flows/symptom-analyzer-flow';
import { Progress } from '@/components/ui/progress';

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
    <>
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
            </CardContent>
            <CardFooter>
                <Button onClick={handleAnalyze} disabled={loading || !symptoms.trim()}>
                {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Analyzing...</> : 'Analyze Symptoms'}
                </Button>
            </CardFooter>
        </Card>

        {loading && (
            <Card>
                <CardContent className="p-6">
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Analyzing possible diagnoses...</span>
                    </div>
                </CardContent>
            </Card>
        )}

        {prediction?.possible_conditions && (
            <Card>
                 <CardHeader>
                    <CardTitle>Possible Diagnoses</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                     <div className="space-y-4">
                        {prediction.possible_conditions.map((item, index) => (
                            <div key={index} className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm font-medium">{item.condition}</span>
                                    <span className="text-sm font-semibold">{item.probability}%</span>
                                </div>
                                <Progress value={item.probability} />
                            </div>
                        ))}
                     </div>
                    <div className="flex items-start gap-2 text-xs text-muted-foreground border-l-2 border-amber-500 pl-3">
                        <AlertTriangle className="h-4 w-4 mt-0.5 text-amber-500 flex-shrink-0" />
                        <p>
                            This is an AI-generated prediction and is not a substitute for professional medical advice. Always consult with a qualified healthcare provider for any medical concerns.
                        </p>
                    </div>
                </CardContent>
            </Card>
        )}
    </>
  );
}
