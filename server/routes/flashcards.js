import express from 'express';
import Flashcard from '../models/Flashcard.js';
import Subject from '../models/Subject.js';
import { protect } from '../middleware/auth.js';
import ollama from 'ollama';

const router = express.Router();
router.use(protect);

function calcNextReview(difficulty) {
  const now = new Date();
  const days = { Easy: 7, Medium: 3, Hard: 1 };
  now.setDate(now.getDate() + (days[difficulty] || 3));
  return now;
}

async function generateFlashcardsAI({ subject, topic, count }) {
  const prompt = `Create ${count} flashcards about "${topic}" for subject "${subject}".
Respond with ONLY a JSON array like this exact format with no extra quotes around objects:
[
{"front":"Question 1?","back":"Answer 1","difficulty":"Easy"},
{"front":"Question 2?","back":"Answer 2","difficulty":"Medium"},
{"front":"Question 3?","back":"Answer 3","difficulty":"Hard"}
]
Rules:
- NO quotes around the objects themselves
- NO markdown, NO explanation, NO code blocks
- difficulty must be Easy, Medium, or Hard
- Respond with the array only, nothing else`;

  const response = await ollama.chat({
    model: 'llama3.2',
    messages: [{ role: 'user', content: prompt }],
    options: { temperature: 0.3, num_predict: 2048 },
  });

  const raw = response.message.content.trim();
  console.log('Raw AI response:', raw.slice(0, 300));

  // Fix the specific issue where Ollama wraps objects in extra quotes
  // Converts ["{"front":"x"}"] to [{"front":"x"}]
  const cleaned = raw
    .replace(/"\{/g, '{')      // remove " before {
    .replace(/\}"/g, '}')      // remove " after }
    .replace(/\\"/g, '"')      // unescape \" to "
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ') // remove control chars
    .replace(/,\s*]/g, ']')    // trailing commas in arrays
    .replace(/,\s*}/g, '}');   // trailing commas in objects

  let cards = null;

  // Strategy 1: direct parse of cleaned
  try { cards = JSON.parse(cleaned); } catch (_) {}

  // Strategy 2: extract array from cleaned
  if (!cards) {
    try {
      const start = cleaned.indexOf('[');
      const end   = cleaned.lastIndexOf(']');
      if (start !== -1 && end !== -1) {
        cards = JSON.parse(cleaned.slice(start, end + 1));
      }
    } catch (_) {}
  }

  // Strategy 3: extract array from raw
  if (!cards) {
    try {
      const start = raw.indexOf('[');
      const end   = raw.lastIndexOf(']');
      if (start !== -1 && end !== -1) {
        const slice = raw.slice(start, end + 1)
          .replace(/"\{/g, '{')
          .replace(/\}"/g, '}')
          .replace(/\\"/g, '"');
        cards = JSON.parse(slice);
      }
    } catch (_) {}
  }

  // Strategy 4: line-by-line object extraction
  if (!cards) {
    try {
      const objects = [];
      const objMatches = raw.matchAll(/\{[^{}]+\}/g);
      for (const match of objMatches) {
        try {
          let objStr = match[0]
            .replace(/\\"/g, '"')
            .replace(/"\{/g, '{')
            .replace(/\}"/g, '}');
          const obj = JSON.parse(objStr);
          if (obj.front && obj.back) objects.push(obj);
        } catch (_) {}
      }
      if (objects.length > 0) cards = objects;
    } catch (_) {}
  }

  if (!cards || !Array.isArray(cards) || cards.length === 0) {
    console.error('All parsing strategies failed. Raw:', raw);
    throw new Error('AI returned invalid format. Please try again.');
  }

  // Validate and clean each card
  const valid = cards
    .filter(c => c && c.front && c.back)
    .slice(0, count)
    .map(c => ({
      front:      String(c.front).trim().replace(/^["']|["']$/g, ''),
      back:       String(c.back).trim().replace(/^["']|["']$/g, ''),
      difficulty: ['Easy','Medium','Hard'].includes(c.difficulty) ? c.difficulty : 'Medium',
    }))
    .filter(c => c.front.length > 0 && c.back.length > 0);

  if (valid.length === 0) {
    throw new Error('No valid flashcards could be extracted. Please try again.');
  }

  console.log(`✅ Generated ${valid.length} valid flashcards`);
  return valid;
}

router.post('/generate', async (req, res, next) => {
  try {
    const { subjectId, topic, count = 10 } = req.body;
    if (!subjectId || !topic)
      return res.status(400).json({ success: false, message: 'subjectId and topic required', data: null });
    const subject = await Subject.findOne({ _id: subjectId, userId: req.user._id });
    if (!subject)
      return res.status(404).json({ success: false, message: 'Subject not found', data: null });
    const generated = await generateFlashcardsAI({ subject: subject.name, topic, count: parseInt(count) });
    const savedCards = await Promise.all(
      generated.map(card => Flashcard.create({
        userId: req.user._id, subjectId,
        front: card.front, back: card.back, difficulty: card.difficulty,
        nextReview: calcNextReview(card.difficulty),
      }))
    );
    res.status(201).json({ success: true, message: `Generated ${savedCards.length} flashcards`, data: savedCards });
  } catch (err) { next(err); }
});

router.get('/:subjectId', async (req, res, next) => {
  try {
    const cards = await Flashcard.find({ userId: req.user._id, subjectId: req.params.subjectId }).sort({ createdAt: -1 });
    const now = new Date();
    const dueCount = cards.filter(c => new Date(c.nextReview) <= now).length;
    res.json({ success: true, message: 'Flashcards fetched', data: { cards, dueCount } });
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { subjectId, front, back, difficulty = 'Medium' } = req.body;
    if (!subjectId || !front || !back)
      return res.status(400).json({ success: false, message: 'subjectId, front and back required', data: null });
    const card = await Flashcard.create({
      userId: req.user._id, subjectId, front, back, difficulty,
      nextReview: calcNextReview(difficulty),
    });
    res.status(201).json({ success: true, message: 'Flashcard created', data: card });
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { front, back, difficulty } = req.body;
    const update = {};
    if (front) update.front = front;
    if (back) update.back = back;
    if (difficulty) { update.difficulty = difficulty; update.nextReview = calcNextReview(difficulty); }
    const card = await Flashcard.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id }, update, { new: true }
    );
    if (!card)
      return res.status(404).json({ success: false, message: 'Flashcard not found', data: null });
    res.json({ success: true, message: 'Flashcard updated', data: card });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await Flashcard.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ success: true, message: 'Flashcard deleted', data: null });
  } catch (err) { next(err); }
});

router.patch('/:id/review', async (req, res, next) => {
  try {
    const { difficulty } = req.body;
    const card = await Flashcard.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { lastReviewed: new Date(), nextReview: calcNextReview(difficulty), difficulty },
      { new: true }
    );
    res.json({ success: true, message: 'Card reviewed', data: card });
  } catch (err) { next(err); }
});

export default router;