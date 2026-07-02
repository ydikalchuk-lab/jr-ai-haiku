import OpenAI from 'openai';
import { SYSTEM_PROMPT, buildUserPrompt } from '../prompts/wasabiTones.js';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/** Extract 3 lines from plain text, stripping markdown, numbering, quotes */
function extractLines(text: string): string[] {
  return text
    .trim()
    .split('\n')
    .map(line => line
      .replace(/^[\d]+[.)\s]+/, '')     // strip "1. " or "1) "
      .replace(/^[-*•]\s*/, '')          // strip markdown bullets
      .replace(/^["'«„『「]\s*/, '')      // strip opening quotes
      .replace(/\s*["'»"』」']?\s*$/, '') // strip closing quotes
      .trim()
    )
    .filter(line => line.length > 0)
    .slice(0, 3);
}

export async function generateHaiku(keywords: string[], language: string, wasabiLevel: number) {
  const userMessage = buildUserPrompt(keywords, language, wasabiLevel);

  // gpt-5-nano works best with a single user message, no system prompt
  // NOTE: max_completion_tokens must NOT be set for this model — it causes empty responses
  const response = await openai.chat.completions.create({
    model: 'gpt-5-nano-2025-08-07',
    messages: [
      { role: 'user', content: userMessage },
    ],
  });

  // Content filter check
  if (response.choices[0]?.finish_reason === 'content_filter') {
    throw Object.assign(new Error('Content filtered'), { code: 'CONTENT_MODERATION', status: 422 });
  }

  const rawContent = response.choices[0].message.content || '';
  console.log('OpenAI raw response:', rawContent.substring(0, 300));

  const lines = extractLines(rawContent);

  if (lines.length === 0 && response.choices[0]?.finish_reason === 'length') {
    // Model hit token limit before generating content — likely rate-limited or prompt too long
    throw Object.assign(new Error('Model returned empty response (token limit reached)'), {
      name: 'ZodError',
      message: 'Empty response',
    });
  }

  if (lines.length < 3) {
    throw Object.assign(new Error('Empty response from AI'), {
      name: 'ZodError',
      message: `Expected 3 lines, got ${lines.length}: "${rawContent.substring(0, 100)}"`,
    });
  }

  return {
    id: crypto.randomUUID(),
    lines: lines.slice(0, 3) as [string, string, string],
    keywords,
    language,
    wasabiLevel,
    createdAt: Date.now(),
  };
}
