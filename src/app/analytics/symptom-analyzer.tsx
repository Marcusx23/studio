'use client';
import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { BrainCircuit } from 'lucide-react';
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
            <div className="p-3 rounded-md bg-muted text-sm">
                <span className="font-semibold">Predicted Condition: </span>{prediction}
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
