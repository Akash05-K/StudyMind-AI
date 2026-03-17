import ollama from 'ollama';
import { queryRelevantChunks } from './ragPipeline.js';

const MODEL       = 'llama3.2';
const EMBED_MODEL = 'nomic-embed-text';

// ── Health check ──────────────────────────────────────────────────────────
export async function checkOllama() {
  try {
    const models    = await ollama.list();
    const modelFound = models.models.some(m => m.name.startsWith('llama3.2'));
    const embedFound = models.models.some(m => m.name.startsWith('nomic-embed-text'));
    return { running: true, modelFound, embedFound };
  } catch {
    return { running: false, modelFound: false, embedFound: false };
  }
}

// ── Generate short title ──────────────────────────────────────────────────
export async function generateTitle(message) {
  try {
    const response = await ollama.chat({
      model: MODEL,
      messages: [{
        role: 'user',
        content: `Summarize this message into a short 4-6 word chat title.
Return ONLY the title, no punctuation, no quotes, no explanation.
Message: "${message}"`,
      }],
      options: { temperature: 0.3, num_predict: 20 },
    });
    return response.message.content.trim().slice(0, 60);
  } catch {
    return message.slice(0, 50);
  }
}

// ── Normal chat stream ────────────────────────────────────────────────────
export async function streamChat({ subjectName, history, userMessage, onToken }) {
  const systemPrompt = `You are StudyMind AI, an expert tutor helping a student study "${subjectName}".
Be clear, concise, and educational. Use examples when helpful.
Format code with triple backticks. Use bullet points for lists.
Keep responses focused and well-structured.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.map(m => ({ role: m.role, content: m.content })),
    { role: 'user', content: userMessage },
  ];

  let fullText = '';
  const stream = await ollama.chat({
    model: MODEL, messages, stream: true,
    options: { temperature: 0.7, num_predict: 1024 },
  });

  for await (const chunk of stream) {
    const token = chunk.message?.content || '';
    fullText += token;
    onToken(token);
  }
  return fullText;
}

// ── RAG chat stream ───────────────────────────────────────────────────────
export async function streamRAGChat({ subjectId, subjectName, history, userMessage, onToken }) {
  // Retrieve relevant chunks
  const chunks = await queryRelevantChunks({ subjectId, query: userMessage });

  let contextBlock = '';
  let sources = [];

  if (chunks.length > 0) {
    contextBlock = chunks
      .map((c, i) => `[Source ${i + 1} — ${c.filename}, chunk ${c.chunkIndex}]\n${c.content}`)
      .join('\n\n---\n\n');
    sources = chunks.map(c => ({ filename: c.filename, chunk: c.chunkIndex }));
  }

  const systemPrompt = chunks.length > 0
    ? `You are StudyMind AI, a tutor for "${subjectName}".
The student has uploaded study notes. Answer ONLY using the provided context below.
If the answer is not in the context, say "I couldn't find this in your uploaded notes."
Always cite which source you used (e.g., "According to [filename]...").
Be clear, structured, and educational.

CONTEXT FROM UPLOADED NOTES:
${contextBlock}`
    : `You are StudyMind AI, an expert tutor for "${subjectName}".
The student has notes uploaded but no relevant content was found for this query.
Answer from your general knowledge and mention that the notes didn't cover this topic.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.map(m => ({ role: m.role, content: m.content })),
    { role: 'user', content: userMessage },
  ];

  let fullText = '';
  const stream = await ollama.chat({
    model: MODEL, messages, stream: true,
    options: { temperature: 0.4, num_predict: 1024 },
  });

  for await (const chunk of stream) {
    const token = chunk.message?.content || '';
    fullText += token;
    onToken(token);
  }

  return { fullText, sources, chunksFound: chunks.length };
}