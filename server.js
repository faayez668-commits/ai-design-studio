import 'dotenv/config';
import express from 'express';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const limiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: 'وصلت إلى حد الاستخدام التجريبي لهذا الوقت. حاول لاحقاً.' } });
app.use('/api/', limiter);

app.get('/api/status', (_req, res) => {
  res.json({ ok: true, openaiConfigured: Boolean(process.env.OPENAI_API_KEY), falConfigured: Boolean(process.env.FAL_KEY) });
});

app.post('/api/idea', async (req, res) => {
  const prompt = String(req.body?.prompt ?? '').trim();
  if (!prompt || prompt.length > 2000) return res.status(400).json({ error: 'اكتب وصفاً من 1 إلى 2000 حرف.' });
  if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: 'لم يتم إعداد OpenAI API على الخادم بعد. أضف المفتاح إلى ملف .env.' });
  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-4.1-mini', input: `أنت المدير الإبداعي لمنصة AI Design Studio. ساعد المستخدم بالعربية في تطوير فكرة تصميم عملية ومفصلة. لا تدّع أنك أنشأت صورة أو فيديو. طلب المستخدم: ${prompt}` })
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data?.error?.message || 'تعذر الاتصال بخدمة OpenAI.' });
    const output = data.output_text || (data.output || []).flatMap(x => x.content || []).map(x => x.text || '').join('\n');
    res.json({ text: output || 'لم يصل نص من النموذج.' });
  } catch {
    res.status(502).json({ error: 'تعذر الاتصال بخدمة الذكاء الاصطناعي. تحقق من إعدادات الخادم.' });
  }
});

app.post('/api/image', async (req, res) => {
  const prompt = String(req.body?.prompt ?? '').trim();
  if (!prompt || prompt.length > 1000) return res.status(400).json({ error: 'اكتب وصفاً للصورة من 1 إلى 1000 حرف.' });
  if (!process.env.FAL_KEY) return res.status(503).json({ error: 'لم يتم إعداد fal.ai على الخادم بعد. أضف المفتاح إلى ملف .env.' });
  const model = process.env.FAL_IMAGE_MODEL || 'fal-ai/flux/schnell';
  try {
    const response = await fetch(`https://queue.fal.run/${model}`, {
      method: 'POST',
      headers: { Authorization: `Key ${process.env.FAL_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, image_size: 'landscape_4_3', num_images: 1 })
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data?.detail || data?.message || 'تعذر بدء توليد الصورة. تحقق من نموذج fal.ai وإعداداته.' });
    if (data.images?.[0]?.url) return res.json({ imageUrl: data.images[0].url });
    if (data.response_url) return res.json({ pending: true, responseUrl: data.response_url, statusUrl: data.status_url, requestId: data.request_id });
    res.status(502).json({ error: 'استلم الخادم استجابة غير متوقعة من fal.ai.' });
  } catch {
    res.status(502).json({ error: 'تعذر الاتصال بخدمة fal.ai.' });
  }
});

app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`AI Design Studio running on http://localhost:${port}`));
