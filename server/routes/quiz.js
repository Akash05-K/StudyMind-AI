import express from 'express';
import Quiz from '../models/Quiz.js';
import Subject from '../models/Subject.js';
import Progress from '../models/Progress.js';
import { protect } from '../middleware/auth.js';
import ollama from 'ollama';

const router = express.Router();
router.use(protect);

async function generateQuizAI({ subject, topic, difficulty, count }) {
  const prompt = `Create ${count} multiple choice questions about "${topic}" for subject "${subject}". Difficulty: ${difficulty}.
Respond with ONLY a JSON array in this exact format:
[
{"question":"Question 1?","options":["Option A","Option B","Option C","Option D"],"correct":0,"explanation":"Why A is correct"},
{"question":"Question 2?","options":["Option A","Option B","Option C","Option D"],"correct":1,"explanation":"Why B is correct"}
]
Rules:
- NO quotes around the objects themselves
- NO markdown, NO explanation text, NO code blocks
- correct is the index (0,1,2,3) of the right answer
- Respond with the array only`;

  const response = await ollama.chat({
    model: 'llama3.2',
    messages: [{ role: 'user', content: prompt }],
    options: { temperature: 0.4, num_predict: 3000 },
  });

  const raw = response.message.content.trim();
  console.log('Raw quiz response:', raw.slice(0, 300));

  const cleaned = raw
    .replace(/"\{/g, '{')
    .replace(/\}"/g, '}')
    .replace(/\\"/g, '"')
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
    .replace(/,\s*]/g, ']')
    .replace(/,\s*}/g, '}');

  let questions = null;

  // Strategy 1: direct parse of cleaned
  try { questions = JSON.parse(cleaned); } catch (_) {}

  // Strategy 2: extract array from cleaned
  if (!questions) {
    try {
      const start = cleaned.indexOf('[');
      const end   = cleaned.lastIndexOf(']');
      if (start !== -1 && end !== -1) {
        questions = JSON.parse(cleaned.slice(start, end + 1));
      }
    } catch (_) {}
  }

  // Strategy 3: raw extraction
  if (!questions) {
    try {
      const start = raw.indexOf('[');
      const end   = raw.lastIndexOf(']');
      if (start !== -1 && end !== -1) {
        const slice = raw.slice(start, end + 1)
          .replace(/"\{/g, '{')
          .replace(/\}"/g, '}')
          .replace(/\\"/g, '"');
        questions = JSON.parse(slice);
      }
    } catch (_) {}
  }

  // Strategy 4: extract individual objects
  if (!questions) {
    try {
      const objects = [];
      const lines = raw.split('\n');
      let current = '';
      for (const line of lines) {
        current += line;
        try {
          const fixed = current.replace(/"\{/g, '{').replace(/\}"/g, '}').replace(/\\"/g, '"');
          const obj = JSON.parse(fixed);
          if (obj.question && obj.options) { objects.push(obj); current = ''; }
        } catch (_) {}
      }
      if (objects.length > 0) questions = objects;
    } catch (_) {}
  }

  if (!questions || !Array.isArray(questions) || questions.length === 0) {
    console.error('Quiz parsing failed. Raw:', raw);
    throw new Error('AI returned invalid format. Please try again.');
  }

  const valid = questions
    .filter(q => q && q.question && Array.isArray(q.options))
    .slice(0, count)
    .map(q => ({
      question:    String(q.question).trim(),
      options:     q.options.slice(0, 4).map(o => String(o).trim()),
      correct:     typeof q.correct === 'number' ? Math.min(q.correct, 3) : 0,
      explanation: String(q.explanation || '').trim(),
    }))
    .filter(q => q.question.length > 0 && q.options.length === 4);

  if (valid.length === 0) {
    throw new Error('No valid questions extracted. Please try again.');
  }

  console.log(`✅ Generated ${valid.length} valid quiz questions`);
  return valid;
}


router.post('/generate', async (req, res, next) => {
  try {
    const { subjectId, topic, difficulty = 'Medium', count = 10 } = req.body;
    if (!subjectId || !topic)
      return res.status(400).json({ success: false, message: 'subjectId and topic required', data: null });
    const subject = await Subject.findOne({ _id: subjectId, userId: req.user._id });
    if (!subject)
      return res.status(404).json({ success: false, message: 'Subject not found', data: null });
    const questions = await generateQuizAI({ subject: subject.name, topic, difficulty, count: parseInt(count) });
    const quiz = await Quiz.create({
      userId: req.user._id, subjectId, questions,
      totalQuestions: questions.length, score: 0, timeTaken: 0,
    });
    res.status(201).json({ success: true, message: 'Quiz generated', data: quiz });
  } catch (err) { next(err); }
});

router.post('/submit', async (req, res, next) => {
  try {
    const { quizId, answers, timeTaken, subjectId } = req.body;
    const quiz = await Quiz.findOne({ _id: quizId, userId: req.user._id });
    if (!quiz)
      return res.status(404).json({ success: false, message: 'Quiz not found', data: null });

    let score = 0;
    const weakTopics = [];
    const results = quiz.questions.map((q, i) => {
      const userAnswer = answers[i] ?? -1;
      const isCorrect  = userAnswer === q.correct;
      if (isCorrect) score++;
      else weakTopics.push(q.question.slice(0, 80));
      return { question: q.question, options: q.options, correct: q.correct, userAnswer, isCorrect, explanation: q.explanation };
    });

    const percentage = Math.round((score / quiz.totalQuestions) * 100);
    quiz.score = score; quiz.timeTaken = timeTaken || 0;
    await quiz.save();

    if (subjectId) {
      await Progress.create({
        userId: req.user._id, subjectId, date: new Date(),
        quizScore: percentage, weakTopics,
        studyMinutes: Math.round((timeTaken || 0) / 60),
      });
    }

    res.json({ success: true, message: 'Quiz submitted', data: { score, total: quiz.totalQuestions, percentage, timeTaken: quiz.timeTaken, results, weakTopics } });
  } catch (err) { next(err); }
});

router.get('/:subjectId', async (req, res, next) => {
  try {
    const quizzes = await Quiz.find({ userId: req.user._id, subjectId: req.params.subjectId })
      .sort({ createdAt: -1 }).select('score totalQuestions timeTaken createdAt');
    res.json({ success: true, message: 'Quiz history fetched', data: quizzes });
  } catch (err) { next(err); }
});

export default router;