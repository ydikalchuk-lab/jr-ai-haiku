export const SYSTEM_PROMPT = `You are a haiku master. Write a haiku — exactly 3 lines.
No extra text, no explanations, no formatting. Only the 3 lines.`;

export const WASABI_TONES: Record<number, string> = {
  0: 'calm and classical, serene nature',
  1: 'gentle, warm, nostalgic',
  2: 'playful, lighthearted, with a small surprise',
  3: 'sharp edge, ironic contrast, unexpected twist',
  4: 'bold, intense, startling imagery',
  5: 'near-absurd, surreal, dark humor',
  6: 'MAXIMUM ABSURDITY, chaotic, surreal, Dadaist',
};

export const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English', uk: 'Українська', ja: '日本語', pl: 'Polski',
  de: 'Deutsch', fr: 'Français', es: 'Español', it: 'Italiano',
  pt: 'Português', zh: '中文', ko: '한국어', ar: 'العربية',
};

export function buildUserPrompt(keywords: string[], language: string, wasabiLevel: number): string {
  const langName = LANGUAGE_NAMES[language] || language;
  const tone = WASABI_TONES[wasabiLevel] ?? WASABI_TONES[0];
  return `Write a haiku in ${langName} about: ${keywords.join(', ')}. Style: ${tone}. Only the 3 lines:`;
}

export function wasabiToTemperature(level: number): number {
  return 0.7 + level * 0.08;
}
