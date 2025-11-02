'use client';
import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { BrainCircuit, AlertTriangle } from 'lucide-react';
import { analyzeSymptoms, type SymptomAnalysisInput } from '@/ai/flows/symptom-analyzer-flow';

export function SymptomAnalyzer() {
    const [symptoms, setSymptoms] = useState('');
    const [prediction, setPrediction] = useState('');
    const [loading, setLoading] = useState(false);

    const handleAnalyze = async () => {
        if (!symptoms.trim()) return;
        setLoading(true);
        setPrediction('');
        try {
            const input: SymptomAnalysisInput = { symptoms };
            const result = await analyzeSymptoms(input);
            setPrediction(result.predicted_condition);
        } catch (error) {
            console.error("Error analyzing symptoms:", error);
            setPrediction("Sorry, I couldn't analyze the symptoms right now.");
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
          Enter symptoms to get an AI-based prediction of the possible condition.
        </p>
        <Textarea
          placeholder="e.g., fever, cough, headache"
          value={symptoms}
          onChange={(e) => setSymptoms(e.target.value)}
        />
        {prediction && (
            <div className="space-y-3">
                <div className="p-3 rounded-md bg-muted text-sm">
                    <span className="font-semibold">Predicted Condition: </span>{prediction}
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
          {loading ? 'Analyzing...' : 'Analyze Symptoms'}
        </Button>
      </CardFooter>
    </Card>
  );
}
