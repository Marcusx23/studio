'use server';
/**
 * @fileOverview An AI flow for forecasting upcoming illnesses.
 *
 * - illnessForecast - A function that returns a prediction of illnesses.
 * - IllnessForecastOutput - The return type for the illnessForecast function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const IllnessForecastOutputSchema = z.object({
  predicted_illnesses: z.array(z.string()).describe('A list of three illnesses that are likely to be common next month.'),
});
export type IllnessForecastOutput = z-infer<typeof IllnessForecastOutputSchema>;

export async function illnessForecast(): Promise<IllnessForecastOutput> {
  return illnessForecastFlow();
}

const prompt = ai.definePrompt({
  name: 'illnessForecastPrompt',
  output: { schema: IllnessForecastOutputSchema },
  prompt: `Based on general seasonal and historical data for a school clinic setting, predict three common illnesses that might see an increase in cases next month. Provide only the names of the illnesses.`,
});

const illnessForecastFlow = ai.defineFlow(
  {
    name: 'illnessForecastFlow',
    outputSchema: IllnessForecastOutputSchema,
  },
  async () => {
    const { output } = await prompt();
    return output!;
  }
);
