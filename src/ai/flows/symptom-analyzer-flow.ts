'use server';
/**
 * @fileOverview An AI flow for analyzing symptoms to predict a medical condition.
 *
 * - analyzeSymptoms - A function that handles the symptom analysis process.
 * - SymptomAnalysisInput - The input type for the analyzeSymptoms function.
 * - SymptomAnalysisOutput - The return type for the analyzeSymptoms function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SymptomAnalysisInputSchema = z.object({
  symptoms: z.string().describe('A comma-separated list of symptoms.'),
});
export type SymptomAnalysisInput = z.infer<typeof SymptomAnalysisInputSchema>;

const SymptomAnalysisOutputSchema = z.object({
    possible_conditions: z.array(z.object({
        condition: z.string().describe('A possible medical condition.'),
        probability: z.number().describe('The estimated probability of this condition, as a percentage (e.g., 85 for 85%).'),
    })).describe('A list of the top 3 most likely medical conditions and their estimated probabilities. If the symptoms are not valid medical symptoms, return an empty array.'),
    reasoning: z.string().describe('A brief explanation for the predicted conditions based on the provided symptoms. If the symptoms are not valid, state that you cannot make a prediction based on the input. Must be 1-2 sentences.'),
    recommendations: z.string().describe('A list of general health recommendations based on the symptoms. If the symptoms are not valid, this should be empty.'),
});
export type SymptomAnalysisOutput = z.infer<typeof SymptomAnalysisOutputSchema>;

export async function analyzeSymptoms(input: SymptomAnalysisInput): Promise<SymptomAnalysisOutput> {
  return symptomAnalyzerFlow(input);
}

const prompt = ai.definePrompt({
  name: 'symptomAnalyzerPrompt',
  input: { schema: SymptomAnalysisInputSchema },
  output: { schema: SymptomAnalysisOutputSchema },
  prompt: `You are a medical expert. First, determine if the provided symptoms appear to be valid medical symptoms.

If the symptoms are valid, predict the top 3 most likely medical conditions and their estimated probability. Also provide a brief and concise reasoning (1-2 sentences) for your predictions and some general health recommendations.

If the symptoms seem nonsensical or not medically related (e.g., 'xakaafzzz', 'computer is slow'), respond by stating that you cannot make a prediction from the given input in the 'reasoning' field, and leave 'possible_conditions' and 'recommendations' empty.

Symptoms: {{{symptoms}}}
Provide only the names of the conditions, their probability, the reasoning, and the recommendations based on these instructions.`,
});

const symptomAnalyzerFlow = ai.defineFlow(
  {
    name: 'symptomAnalyzerFlow',
    inputSchema: SymptomAnalysisInputSchema,
    outputSchema: SymptomAnalysisOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
