import { Router, Request, Response } from 'express';
import { generateRequestSchema } from '../validation/schema.js';
import { checkContent } from '../services/moderation.js';
import { generateHaiku } from '../services/openai.js';

const router = Router();

router.post('/api/generate-haiku', async (req: Request, res: Response) => {
  try {
    // 1. Validate request body
    const parsed = generateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Некоректний запит',
        retryable: false,
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    const { keywords, language, wasabiLevel } = parsed.data;

    // 2. Content moderation
    const moderation = checkContent(keywords);
    if (!moderation.passed) {
      res.status(422).json({
        error: 'Ваш запит містить недопустимий вміст. Змініть ключові слова.',
        retryable: false,
        code: 'CONTENT_MODERATION',
      });
      return;
    }

    // 3. Generate
    const result = await generateHaiku(keywords, language, wasabiLevel);
    res.json(result);
  } catch (err: any) {
    // 4. Error mapping
    if (err.code === 'CONTENT_MODERATION') {
      res.status(422).json({
        error: 'Ваш запит містить недопустимий вміст. Змініть ключові слова.',
        retryable: false,
        code: 'CONTENT_MODERATION',
      });
      return;
    }
    if (err.status === 429 || err.code === 'rate_limit_exceeded') {
      res.status(429).json({
        error: 'Забагато запитів. Зачекайте кілька секунд.',
        retryable: true,
        code: 'OPENAI_RATE_LIMIT',
      });
      return;
    }
    if (err.name === 'AbortError' || err.code === 'ETIMEDOUT') {
      res.status(504).json({
        error: 'Генерація зайняла забагато часу. Спробуйте ще раз.',
        retryable: true,
        code: 'OPENAI_TIMEOUT',
      });
      return;
    }
    // Zod parse error from OpenAI response
    if (err.name === 'ZodError') {
      console.error('OpenAI response parse error:', err.message);
      res.status(502).json({
        error: 'Неочікувана відповідь від сервісу. Спробуйте ще раз.',
        retryable: true,
        code: 'EMPTY_RESPONSE',
      });
      return;
    }
    // Generic OpenAI error
    console.error('OpenAI error:', err.message, err.status, err.code, err.type);
    if (err.error) console.error('OpenAI inner error:', JSON.stringify(err.error));
    res.status(502).json({
      error: 'Сервіс генерації тимчасово недоступний. Спробуйте пізніше.',
      retryable: true,
      code: 'OPENAI_ERROR',
    });
  }
});

export default router;
