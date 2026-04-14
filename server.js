require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const XAI_API_KEY = process.env.XAI_API_KEY || '';
const XAI_MODEL = process.env.XAI_MODEL || 'grok-3-fast';
const XAI_BASE = process.env.XAI_BASE || 'https://api.x.ai/v1';

const PRODUCTS = [
  'Юридическое сопровождение',
  'Сопровождение сделки',
  'Продажа под ключ',
  'Ипотека',
  'Подбор недвижимости',
  'Оценка недвижимости',
  'Маркетинг объекта',
  'Дистанционное сопровождение',
];

const HOLIDAYS_2026 = new Set([
  '2026-01-01','2026-01-02','2026-01-03','2026-01-04','2026-01-05',
  '2026-01-06','2026-01-07','2026-01-08','2026-02-23','2026-03-09',
  '2026-05-01','2026-05-04','2026-05-11','2026-06-12','2026-11-04',
  '2026-12-31',
]);

function isWorkday(ds) {
  const dow = new Date(ds).getDay();
  return dow !== 0 && dow !== 6 && !HOLIDAYS_2026.has(ds);
}

function getWorkdays(startDate, weeks) {
  const days = [];
  const start = new Date(startDate);
  for (let i = 0; i < weeks * 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const ds = d.toISOString().slice(0, 10);
    if (isWorkday(ds)) days.push(ds);
  }
  return days;
}

function assignVideoDays(workdays) {
  const set = new Set();
  const byWeek = {};
  workdays.forEach(ds => {
    const d = new Date(ds);
    const wk = d.getFullYear() + '-W' + String(Math.ceil((d - new Date(d.getFullYear(), 0, 1)) / 604800000)).padStart(2, '0');
    (byWeek[wk] = byWeek[wk] || []).push(ds);
  });
  Object.values(byWeek).forEach(days => {
    const pref = days.filter(ds => [1, 3, 5].includes(new Date(ds).getDay()));
    (pref.length >= 3 ? pref.slice(0, 3) : days.slice(0, 3)).forEach(d => set.add(d));
  });
  return set;
}

function stripCodeFences(value) {
  return String(value || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function safeJsonParse(value) {
  try { return JSON.parse(value); } catch { return null; }
}

function extractBalancedJson(text) {
  const s = stripCodeFences(text);
  for (const startChar of ['{', '[']) {
    const start = s.indexOf(startChar);
    if (start === -1) continue;
    const endChar = startChar === '{' ? '}' : ']';
    let depth = 0;
    let inString = false;
    let escape = false;

    for (let i = start; i < s.length; i++) {
      const ch = s[i];
      if (escape) { escape = false; continue; }
      if (ch === '\\') { escape = true; continue; }
      if (ch === '"') { inString = !inString; continue; }
      if (inString) continue;
      if (ch === startChar) depth += 1;
      if (ch === endChar) depth -= 1;
      if (depth === 0) return s.slice(start, i + 1);
    }
  }
  return s;
}

function normalizeMultilineText(text) {
  return String(text || '')
    .replace(/\r/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function ensurePostLength(text) {
  let out = normalizeMultilineText(text);
  if (out.length > 900) out = out.slice(0, 900).trim();
  return out;
}

function extractPlainText(raw) {
  if (!raw) return '';
  const cleaned = stripCodeFences(raw);
  const direct = safeJsonParse(cleaned);
  if (typeof direct === 'string') return normalizeMultilineText(direct);
  if (direct && typeof direct.text === 'string') return normalizeMultilineText(direct.text);

  const parsed = safeJsonParse(extractBalancedJson(cleaned));
  if (typeof parsed === 'string') return normalizeMultilineText(parsed);
  if (parsed && typeof parsed.text === 'string') return normalizeMultilineText(parsed.text);

  const match = cleaned.match(/"text"\s*:\s*"([\s\S]*?)"\s*}\s*$/);
  if (match) {
    return normalizeMultilineText(
      match[1]
        .replace(/\\"/g, '"')
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, '')
        .replace(/\\t/g, '\t')
    );
  }
  return normalizeMultilineText(cleaned);
}

function parsePlanFromModel(raw) {
  const cleaned = stripCodeFences(raw);
  const parsed = safeJsonParse(cleaned) || safeJsonParse(extractBalancedJson(cleaned));
  if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') {
    throw new Error('Не удалось распарсить план из ответа модели.');
  }
  return parsed;
}

async function callGrok({ system, user, maxTokens = 4096, jsonMode = false }) {
  if (!XAI_API_KEY) throw new Error('XAI_API_KEY не задан. Добавьте его в .env файл.');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 120000);

  let res;
  try {
    res = await fetch(`${XAI_BASE}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${XAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: XAI_MODEL,
        temperature: 0.55,
        max_tokens: maxTokens,
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });
  } finally {
    clearTimeout(timeoutId);
  }

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Grok API ${res.status}: ${txt.slice(0, 500)}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Grok вернул пустой ответ.');
  return text;
}

let tasksStore = {
  tasks: [
    {
      id: 'task-demo-1',
      title: 'Подготовить контент-план на июнь',
      description: 'Составить тематику постов, согласовать с командой',
      status: 'waiting',
      priority: 'high',
      assignee: 'Екатерина',
      createdBy: 'admin',
      createdAt: Date.now() - 86400000 * 2,
      dueDate: '2026-05-30',
      tags: ['контент', 'планирование'],
    },
    {
      id: 'task-demo-2',
      title: 'Снять видео по ипотеке с господдержкой',
      description: 'Сценарий готов, нужна съёмка и монтаж',
      status: 'in_progress',
      priority: 'medium',
      assignee: 'admin',
      createdBy: 'admin',
      createdAt: Date.now() - 86400000,
      dueDate: '2026-04-20',
      tags: ['видео', 'ипотека'],
    },
  ],
  proposed: [],
};

let postProposalsStore = [
  {
    id: 'post-prop-demo-1',
    date: '2026-04-21',
    slot: 'Доп. слот',
    type: 'Пост',
    title: 'Кейс: как сократить срок выхода на сделку',
    product: 'Сопровождение сделки',
    text: 'Короткий демонстрационный пост для предложений редакторов. После одобрения он появится в контент-плане выбранного дня.',
    proposedBy: 'Екатерина',
    createdAt: Date.now() - 1000 * 60 * 90,
  },
];

app.get('/api/tasks', (_, res) => res.json(tasksStore));

app.post('/api/tasks', (req, res) => {
  const { title, description, priority, assignee, dueDate, tags, createdBy } = req.body || {};
  if (!title) return res.status(400).json({ error: 'title required' });

  const task = {
    id: 'task-' + Date.now(),
    title,
    description: description || '',
    status: 'waiting',
    priority: priority || 'medium',
    assignee: assignee || '',
    createdBy: createdBy || '',
    createdAt: Date.now(),
    dueDate: dueDate || '',
    tags: Array.isArray(tags) ? tags : [],
  };

  tasksStore.tasks.unshift(task);
  res.json(task);
});

app.patch('/api/tasks/:id', (req, res) => {
  const idx = tasksStore.tasks.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'not found' });
  tasksStore.tasks[idx] = { ...tasksStore.tasks[idx], ...req.body };
  res.json(tasksStore.tasks[idx]);
});

app.delete('/api/tasks/:id', (req, res) => {
  tasksStore.tasks = tasksStore.tasks.filter(t => t.id !== req.params.id);
  res.json({ ok: true });
});

app.post('/api/tasks/propose', (req, res) => {
  const { title, description, proposedBy } = req.body || {};
  if (!title) return res.status(400).json({ error: 'title required' });

  const proposal = {
    id: 'prop-' + Date.now(),
    title,
    description: description || '',
    proposedBy: proposedBy || 'Аноним',
    createdAt: Date.now(),
  };

  tasksStore.proposed.unshift(proposal);
  res.json(proposal);
});

app.patch('/api/tasks/proposals/:id/approve', (req, res) => {
  const idx = tasksStore.proposed.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'not found' });

  const prop = tasksStore.proposed[idx];
  const task = {
    id: 'task-' + Date.now(),
    title: prop.title,
    description: prop.description,
    status: 'waiting',
    priority: 'medium',
    assignee: '',
    createdBy: prop.proposedBy,
    createdAt: Date.now(),
    dueDate: '',
    tags: [],
  };

  tasksStore.tasks.unshift(task);
  tasksStore.proposed.splice(idx, 1);
  res.json(task);
});

app.delete('/api/tasks/proposals/:id', (req, res) => {
  tasksStore.proposed = tasksStore.proposed.filter(p => p.id !== req.params.id);
  res.json({ ok: true });
});

app.get('/api/post-proposals', (_, res) => {
  res.json({ items: postProposalsStore });
});

app.post('/api/post-proposals', (req, res) => {
  const { date, slot, type, title, product, text, proposedBy } = req.body || {};
  if (!date || !title || !text) return res.status(400).json({ error: 'date, title, text required' });

  const proposal = {
    id: 'post-prop-' + Date.now(),
    date,
    slot: slot || 'Доп. слот',
    type: type || 'Пост',
    title,
    product: product || PRODUCTS[0],
    text,
    proposedBy: proposedBy || 'Аноним',
    createdAt: Date.now(),
  };

  postProposalsStore.unshift(proposal);
  res.json(proposal);
});

app.delete('/api/post-proposals/:id', (req, res) => {
  postProposalsStore = postProposalsStore.filter(p => p.id !== req.params.id);
  res.json({ ok: true });
});

app.post('/api/generate-plan', async (req, res) => {
  if (!XAI_API_KEY) return res.status(500).json({ error: 'XAI_API_KEY не задан.' });

  const { startDate, weeks = 4, focus, tone } = req.body || {};
  const baseDate = startDate || new Date().toISOString().slice(0, 10);
  const workdays = getWorkdays(baseDate, weeks);
  const videoDays = assignVideoDays(workdays);

  const system = `Ты — топовый SMM-стратег агентства недвижимости "Самолет Плюс".
Сгенерируй контент-план строго в формате JSON-объекта. Ответ — только валидный JSON, без markdown и пояснений.

Структура JSON:
{
  "YYYY-MM-DD": [
    {
      "slot": "Утро",
      "type": "Пост",
      "title": "Заголовок до 10 слов",
      "product": "одно из: ${PRODUCTS.join(' | ')}",
      "text": "полный текст публикации",
      "likes": 0,
      "userLiked": false,
      "comments": []
    },
    { ...вторая публикация... }
  ]
}

ТРЕБОВАНИЯ К ТЕКСТУ:
Пост:
- 500–700 символов без заголовка
- 4 абзаца, разделённых пустой строкой
- 1 абзац: сильная зацепка по теме недвижимости
- 2 абзац: конкретика, риски, детали
- 3 абзац: решение через продукт Самолет Плюс
- 4 абзац: CTA с ключевым словом
- не превращай текст в одно предложение
- без нумерации, без markdown

Видео:
- 280–420 символов
- структура: хук → 3 тезиса → решение → CTA
- тоже полноценный текст, не одно предложение

Стиль: ${tone || 'профессиональный и конкретный'}
Темы уникальны, продукты чередуются равномерно.
На каждый рабочий день ровно 2 публикации.
Видео должно быть 3 раза в неделю, остальные публикации — посты.`;

  const BATCH_SIZE = 5;
  const batches = [];
  for (let i = 0; i < workdays.length; i += BATCH_SIZE) batches.push(workdays.slice(i, i + BATCH_SIZE));

  const fullPlan = {};
  const usedTitles = [];

  try {
    for (let bi = 0; bi < batches.length; bi++) {
      const batch = batches[bi];
      const schedule = batch.map(ds =>
        videoDays.has(ds) ? `${ds}: [Пост(Утро), Видео(Вечер)]` : `${ds}: [Пост(Утро), Пост(Вечер)]`
      ).join('\n');

      const focusHint = focus ? `Фокус: ${focus}\n` : '';
      const usedHint = usedTitles.length ? `Не повторять темы: ${usedTitles.slice(-20).join('; ')}\n` : '';
      const user = `${focusHint}${usedHint}Батч ${bi + 1} из ${batches.length}:\n${schedule}`;

      const raw = await callGrok({ system, user, maxTokens: 6500, jsonMode: true });
      const batchPlan = parsePlanFromModel(raw);

      for (const [date, posts] of Object.entries(batchPlan)) {
        if (!Array.isArray(posts)) continue;

        fullPlan[date] = posts.slice(0, 2).map((p, idx) => ({
          slot: idx === 0 ? 'Утро' : 'Вечер',
          type: idx === 1 && videoDays.has(date) ? 'Видео' : 'Пост',
          title: String(p.title || '').trim().slice(0, 80),
          product: PRODUCTS.includes(p.product) ? p.product : PRODUCTS[idx % PRODUCTS.length],
          text: ensurePostLength(normalizeMultilineText(String(p.text || ''))),
          likes: 0,
          userLiked: false,
          comments: Array.isArray(p.comments) ? p.comments : [],
        }));
        posts.forEach(p => { if (p?.title) usedTitles.push(String(p.title)); });
      }
    }

    if (!Object.keys(fullPlan).length) return res.status(500).json({ error: 'Модель вернула пустой план.' });
    res.json({ plan: fullPlan });
  } catch (err) {
    console.error('[generate-plan]', err.message);
    res.status(500).json({ error: err.message });
  }
});

async function regenerateText(req, res) {
  if (!XAI_API_KEY) return res.status(500).json({ error: 'XAI_API_KEY не задан.' });

  const { title, product, text, type } = req.body || {};
  const isVideo = type === 'Видео';

  const system = isVideo
    ? `Ты — SMM-копирайтер агентства недвижимости "Самолет Плюс".
Перепиши видео-сценарий другими словами, сохранив смысл.

Требования:
- 280–420 символов
- структура: хук → 3 тезиса → решение через "${product || 'Самолет Плюс'}" → CTA
- полноценный, связный текст
- без markdown, без нумерации
- верни только готовый текст`
    : `Ты — SMM-копирайтер агентства недвижимости "Самолет Плюс".
Перепиши пост другими словами, сохранив смысл, но сделай его полноценным и публикабельным.

Требования:
- 500–700 символов без заголовка
- 4 абзаца, разделённых пустой строкой
- 1 абзац: яркая зацепка по теме недвижимости
- 2 абзац: конкретика, риски, детали
- 3 абзац: решение через продукт "${product || 'Самолет Плюс'}"
- 4 абзац: CTA с ключевым словом
- не одно предложение
- без markdown и нумерации
- верни только готовый текст поста`;

  const originalText = normalizeMultilineText(String(text || ''));
  const user = `Тема: ${title || ''}
Продукт: ${product || ''}
Оригинал:
${originalText}`;

  try {
    const raw = await callGrok({ system, user, maxTokens: 1600, jsonMode: false });
    const finalText = ensurePostLength(extractPlainText(raw));
    res.json({ text: finalText });
  } catch (err) {
    console.error('[regen-text]', err.message);
    res.status(500).json({ error: err.message });
  }
}

app.post('/api/regen-post', regenerateText);
app.post('/api/regenerate-text', regenerateText);

app.post('/api/generate-prompt', async (req, res) => {
  if (!XAI_API_KEY) return res.status(500).json({ error: 'XAI_API_KEY не задан.' });

  const { title, product, text, promptType } = req.body || {};
  const typeLabel = promptType === 'luma' ? 'видео' : 'карусели';
  const system = `Ты — креативный продюсер контента агентства недвижимости.
Собери один готовый промт для ${typeLabel}.
Верни только чистый текст промта без пояснений.`;

  const user = promptType === 'luma'
    ? `Сделай промт для Luma Labs.
Тема: ${title || ''}
Продукт: ${product || ''}
Основа текста:
${normalizeMultilineText(text || '')}

Требования:
- вертикальный формат 9:16
- 35–45 секунд
- светлый фон, синие акценты
- структура: хук → раскрытие → решение → CTA`
    : `Сделай промт для Gamma-карусели.
Тема: ${title || ''}
Продукт: ${product || ''}
Основа текста:
${normalizeMultilineText(text || '')}

Требования:
- 7 карточек 1080x1350
- белый фон
- синий акцент
- структура: заголовок → проблема → 3 опоры → решение → CTA`;

  try {
    const prompt = extractPlainText(await callGrok({ system, user, maxTokens: 1200, jsonMode: false }));
    res.json({ prompt });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/health', (_, res) => {
  res.json({
    ok: true,
    provider: 'grok',
    model: XAI_MODEL,
    keyLoaded: Boolean(XAI_API_KEY),
    time: new Date().toISOString(),
  });
});

app.get('*', (_, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Самолет Плюс [Grok] -> http://localhost:${PORT}`);
  console.log(`Model: ${XAI_MODEL}`);
  console.log(`Key loaded: ${XAI_API_KEY ? 'yes' : 'no'}`);
});
