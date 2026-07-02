import { z } from 'zod';

export const LANGUAGES = [
  'en', 'uk', 'ja', 'pl', 'de', 'fr',
  'es', 'it', 'pt', 'zh', 'ko', 'ar',
] as const;

export const generateRequestSchema = z.object({
  keywords: z
    .array(z.string().min(1).max(50))
    .min(3, 'Мінімум 3 ключових слова')
    .max(7, 'Максимум 7 ключових слів'),
  language: z.enum(LANGUAGES),
  wasabiLevel: z.number().int().min(0).max(6),
});

export const openaiResponseSchema = z.object({
  lines: z.array(z.string().min(1)).length(3),
});

export type GenerateRequest = z.infer<typeof generateRequestSchema>;
