import { GoogleGenAI } from '@google/genai';

export const ai = new GoogleGenAI({
  apiKey: process.env['GEMINI_API_KEY'],
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

export function isGeminiConfigured(): boolean {
  return Boolean(process.env['GEMINI_API_KEY'] && process.env['GEMINI_API_KEY']!.trim().length > 0);
}
