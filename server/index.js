import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes       from './routes/auth.js';
import subjectRoutes    from './routes/subjects.js';
import chatRoutes       from './routes/chat.js';
import uploadRoutes     from './routes/upload.js';
import flashcardRoutes  from './routes/flashcards.js';
import quizRoutes       from './routes/quiz.js';
import progressRoutes   from './routes/progress.js';
import summarizerRoutes from './routes/summarizer.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api/auth',       authRoutes);
app.use('/api/subjects',   subjectRoutes);
app.use('/api/chat',       chatRoutes);
app.use('/api/upload',     uploadRoutes);
app.use('/api/flashcards', flashcardRoutes);
app.use('/api/quiz',       quizRoutes);
app.use('/api/progress',   progressRoutes);
app.use('/api/summarize',  summarizerRoutes);

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'StudyMind AI server is running' });
});

app.use((err, req, res, next) => {
  console.error('Server Error:', err.stack);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Internal server error', data: null });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
  })
  .catch((err) => { console.error('❌ MongoDB error:', err.message); process.exit(1); });