import express from 'express';
import Session from '../models/Session.js';
import Subject from '../models/Subject.js';
import Upload from '../models/Upload.js';
import { protect } from '../middleware/auth.js';
import { streamChat, streamRAGChat, generateTitle, checkOllama } from '../utils/ollamaClient.js';
import { subjectHasEmbeddings } from '../utils/ragPipeline.js';

const router = express.Router();

router.get('/health', async (req, res) => {
  const status = await checkOllama();
  res.json({ success: true, data: status });
});

router.use(protect);

router.get('/:subjectId', async (req, res, next) => {
  try {
    const sessions = await Session.find({
      userId: req.user._id,
      subjectId: req.params.subjectId,
    }).sort({ pinned: -1, createdAt: -1 }).select('_id title pinned createdAt messages');
    res.json({ success: true, message: 'Sessions fetched', data: sessions });
  } catch (err) { next(err); }
});

router.get('/session/:sessionId', async (req, res, next) => {
  try {
    const session = await Session.findOne({ _id: req.params.sessionId, userId: req.user._id });
    if (!session)
      return res.status(404).json({ success: false, message: 'Session not found', data: null });
    res.json({ success: true, message: 'Session fetched', data: session });
  } catch (err) { next(err); }
});

router.post('/stream', async (req, res, next) => {
  const { subjectId, sessionId, message } = req.body;
  if (!subjectId || !message)
    return res.status(400).json({ success: false, message: 'subjectId and message required', data: null });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  const sendEvent = (type, data) => res.write(`data: ${JSON.stringify({ type, ...data })}\n\n`);

  try {
    const subject = await Subject.findOne({ _id: subjectId, userId: req.user._id });
    if (!subject) { sendEvent('error', { message: 'Subject not found' }); return res.end(); }

    let session;
    const isNewSession = !sessionId;
    if (sessionId) session = await Session.findOne({ _id: sessionId, userId: req.user._id });
    if (!session) session = new Session({ userId: req.user._id, subjectId, messages: [], title: 'New Chat' });

    session.messages.push({ role: 'user', content: message, timestamp: new Date() });
    sendEvent('session', { sessionId: session._id.toString() });

    const historyForContext = session.messages.slice(-11, -1);
    const hasEmbeddings = await subjectHasEmbeddings(subjectId);
    const uploadCount = await Upload.countDocuments({ userId: req.user._id, subjectId, embedded: true });
    const useRAG = hasEmbeddings && uploadCount > 0;

    sendEvent('mode', { ragMode: useRAG, uploadCount });

    let fullReply = '';
    if (useRAG) {
      const result = await streamRAGChat({
        subjectId, subjectName: subject.name,
        history: historyForContext, userMessage: message,
        onToken: (token) => { fullReply += token; sendEvent('token', { token }); },
      });
      fullReply = result.fullText;
      sendEvent('sources', { sources: result.sources, chunksFound: result.chunksFound });
    } else {
      await streamChat({
        subjectName: subject.name, history: historyForContext, userMessage: message,
        onToken: (token) => { fullReply += token; sendEvent('token', { token }); },
      });
    }

    session.messages.push({ role: 'assistant', content: fullReply, timestamp: new Date() });

    if (isNewSession || session.title === 'New Chat') {
      const title = await generateTitle(message);
      session.title = title;
      sendEvent('title', { title });
    }

    await session.save();
    sendEvent('done', { sessionId: session._id.toString(), title: session.title });
    res.end();
  } catch (err) {
    console.error('Stream error:', err.message);
    sendEvent('error', { message: err.message });
    res.end();
  }
});

router.patch('/session/:sessionId/pin', async (req, res, next) => {
  try {
    const session = await Session.findOne({ _id: req.params.sessionId, userId: req.user._id });
    if (!session)
      return res.status(404).json({ success: false, message: 'Session not found', data: null });
    session.pinned = !session.pinned;
    await session.save();
    res.json({ success: true, message: `Session ${session.pinned ? 'pinned' : 'unpinned'}`, data: session });
  } catch (err) { next(err); }
});

router.delete('/session/:sessionId', async (req, res, next) => {
  try {
    await Session.findOneAndDelete({ _id: req.params.sessionId, userId: req.user._id });
    res.json({ success: true, message: 'Session deleted', data: null });
  } catch (err) { next(err); }
});

export default router;