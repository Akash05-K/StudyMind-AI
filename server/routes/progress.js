import express from 'express';
import Progress from '../models/Progress.js';
import Session from '../models/Session.js';
import Quiz from '../models/Quiz.js';
import Flashcard from '../models/Flashcard.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

function calcStreak(entries) {
  if (!entries.length) return 0;
  const days = new Set(entries.map(e => new Date(e.date).toDateString()));
  let streak = 0;
  const d = new Date();
  while (days.has(d.toDateString())) { streak++; d.setDate(d.getDate() - 1); }
  return streak;
}

function getWeekMinutes(entries) {
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const result = days.map(d => ({ day: d, minutes: 0 }));
  const now = new Date(); const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 6);
  entries.filter(e => new Date(e.date) >= weekAgo)
    .forEach(e => { result[new Date(e.date).getDay()].minutes += e.studyMinutes || 0; });
  const todayIdx = now.getDay();
  return [...result.slice(todayIdx + 1), ...result.slice(0, todayIdx + 1)];
}

router.get('/:subjectId', async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const userId = req.user._id;
    const entries = await Progress.find({ userId, subjectId }).sort({ date: -1 });
    const totalChats = await Session.countDocuments({ userId, subjectId });
    const quizzes = await Quiz.find({ userId, subjectId }).sort({ createdAt: -1 });
    const avgQuizScore = quizzes.length > 0
      ? Math.round(quizzes.reduce((s, q) => s + Math.round((q.score / q.totalQuestions) * 100), 0) / quizzes.length) : 0;
    const now = new Date();
    const flashcardsDue = await Flashcard.countDocuments({ userId, subjectId, nextReview: { $lte: now } });
    const totalFlashcards = await Flashcard.countDocuments({ userId, subjectId });
    const streak = calcStreak(entries);
    const quizScores = quizzes.slice(0, 10).reverse().map(q => ({
      date: new Date(q.createdAt).toLocaleDateString(),
      score: Math.round((q.score / q.totalQuestions) * 100),
    }));
    const weekMinutes = getWeekMinutes(entries);
    const allWeak = entries.flatMap(e => e.weakTopics || []);
    const weakMap = {};
    allWeak.forEach(t => { weakMap[t] = (weakMap[t] || 0) + 1; });
    const weakTopics = Object.entries(weakMap).sort((a,b) => b[1]-a[1]).slice(0,10).map(([topic,count]) => ({ topic, count }));
    res.json({ success: true, message: 'Progress fetched', data: { totalChats, avgQuizScore, flashcardsDue, totalFlashcards, totalQuizzes: quizzes.length, streak, quizScores, weekMinutes, weakTopics, entries: entries.slice(0,30) } });
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { subjectId, chatsCount, quizScore, flashcardsReviewed, studyMinutes, weakTopics } = req.body;
    if (!subjectId)
      return res.status(400).json({ success: false, message: 'subjectId required', data: null });
    const entry = await Progress.create({ userId: req.user._id, subjectId, chatsCount, quizScore, flashcardsReviewed, studyMinutes, weakTopics: weakTopics || [], date: new Date() });
    res.status(201).json({ success: true, message: 'Progress saved', data: entry });
  } catch (err) { next(err); }
});

export default router;