import express from 'express';
import ollama from 'ollama';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.post('/', async (req, res, next) => {
  try {
    const { text, mode = 'bullets', eli5 = false } = req.body;
    if (!text || text.trim().length < 10)
      return res.status(400).json({ success: false, message: 'Text is required (min 10 chars)', data: null });

    let prompt;
    if (eli5) {
      prompt = `Explain the following text like I'm 5 years old. Use simple words and fun analogies. Format as bullet points starting with "•".\n\nText:\n"""\n${text}\n"""\n\nSimple explanation:`;
    } else if (mode === 'bullets') {
      prompt = `Summarize the following text into clear bullet points. Start each with "•". Keep bullets short (max 15 words). Extract 5-10 key points.\n\nText:\n"""\n${text}\n"""\n\nBullet summary:`;
    } else if (mode === 'paragraph') {
      prompt = `Write a concise 3-4 sentence paragraph summary of the following text.\n\nText:\n"""\n${text}\n"""\n\nParagraph:`;
    } else if (mode === 'keyterms') {
      prompt = `Extract 8-12 key terms from the following text. Format as: "• **Term**: definition"\n\nText:\n"""\n${text}\n"""\n\nKey terms:`;
    }

    const response = await ollama.chat({
      model: 'llama3.2',
      messages: [{ role: 'user', content: prompt }],
      options: { temperature: 0.3, num_predict: 1024 },
    });

    res.json({ success: true, message: 'Summary generated', data: { summary: response.message.content.trim(), mode, eli5, wordCount: text.split(' ').length } });
  } catch (err) { next(err); }
});

export default router;