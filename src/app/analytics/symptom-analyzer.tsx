'use client';
import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { BrainCircuit, AlertTriangle, Loader2, Lightbulb, ClipboardCheck } from 'lucide-react';
import { analyzeSymptoms, type SymptomAnalysisInput, type SymptomAnalysisOutput } from '@/ai/flows/symptom-analyzer-flow';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';

export function SymptomAnalyzer() {
    const [symptoms, setSymptoms] = useState('');
    const [prediction, setPrediction] = useState<SymptomAnalysisOutput | null>(null);
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();

    const handleAnalyze = async () => {
        if (!symptoms.trim()) return;
        setLoading(true);
        setPrediction(null);
        try {
            const input: SymptomAnalysisInput = { symptoms };
            const result = await analyzeSymptoms(input);
            setPrediction(result);
        } catch (error: any) {
            console.error("Error analyzing symptoms:", error);
            let description = 'An unexpected error occurred. Please try again in a few moments.';
            if (error.message && error.message.includes('503 Service Unavailable')) {
                description = 'The AI model is currently overloaded. Please wait a moment and try again.';
            }
            toast({
                variant: 'destructive',
                title: 'Analysis Failed',
                description: description,
            });
        }
        setLoading(false);
    };
    
    const progressColors = [
        "bg-red-500",    // Highest probability
        "bg-orange-500", // Second highest
        "bg-green-500",  // Third highest
    ];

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
            <CardFooter className="flex-col items-start gap-4">
                <Button onClick={handleAnalyze} disabled={loading || !symptoms.trim()}>
                {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Analyzing...</> : 'Analyze Symptoms'}
                </Button>
                <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-destructive-foreground">
                    <AlertTriangle className="h-4 w-4 !text-destructive" />
                    <AlertTitle className="text-destructive">Disclaimer</AlertTitle>
                    <AlertDescription className="text-destructive/90">
                        This is an AI-generated prediction and is not a substitute for professional medical advice. Always consult with a qualified healthcare provider for any medical concerns.
                    </AlertDescription>
                </Alert>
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
                                <Progress value={item.probability} colorClassName={progressColors[index]} />
                            </div>
                        ))}
                     </div>
                </CardContent>
            </Card>
        )}
        
        {prediction?.reasoning && (
             <Card>
                 <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Lightbulb className="h-5 w-5 text-primary" />
                       AI Reasoning
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">{prediction.reasoning}</p>
                </CardContent>
            </Card>
        )}

        {prediction?.recommendations && (
             <Card>
                 <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <ClipboardCheck className="h-5 w-5 text-primary" />
                       AI Recommendations
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">{prediction.recommendations}</p>
                </CardContent>
            </Card>
        )}
    </>
  );
}
