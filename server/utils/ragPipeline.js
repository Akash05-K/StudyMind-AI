import ollama from 'ollama';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';

const CHROMA_URL    = 'http://localhost:8000';
const EMBED_MODEL   = 'nomic-embed-text';
const CHUNK_SIZE    = 500;
const CHUNK_OVERLAP = 50;
const TOP_K         = 4;

// ── Collection name per subject ────────────────────────────────────────────
function collectionName(subjectId) {
  return `subject_${subjectId.toString().replace(/[^a-zA-Z0-9]/g, '_')}`;
}

// ── Embed texts using Ollama ───────────────────────────────────────────────
async function embedTexts(texts) {
  const embeddings = [];
  for (const text of texts) {
    const res = await ollama.embeddings({ model: EMBED_MODEL, prompt: text });
    embeddings.push(res.embedding);
  }
  return embeddings;
}

// ── Raw fetch helper for ChromaDB v2 REST API ──────────────────────────────
async function chromaFetch(path, method = 'GET', body = null) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${CHROMA_URL}/api/v2${path}`);
  if (!res.ok) {
    // retry with body for POST/PUT/DELETE
    const opts2 = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    if (body) opts2.body = JSON.stringify(body);
    const res2 = await fetch(`${CHROMA_URL}/api/v2${path}`, opts2);
    if (!res2.ok) throw new Error(`ChromaDB ${method} ${path} failed: ${res2.status}`);
    return res2.json();
  }
  return res.json();
}

async function chromaPost(path, body = null) {
  const opts = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${CHROMA_URL}/api/v2${path}`, opts);
  const text = await res.text();
  try { return JSON.parse(text); } catch { return text; }
}

async function chromaDelete(path, body = null) {
  const opts = {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${CHROMA_URL}/api/v2${path}`, opts);
  const text = await res.text();
  try { return JSON.parse(text); } catch { return text; }
}

// ── Check ChromaDB health ──────────────────────────────────────────────────
export async function checkChroma() {
  try {
    const res = await fetch(`${CHROMA_URL}/api/v2/heartbeat`);
    return res.ok;
  } catch {
    return false;
  }
}

// ── Get tenant and database (v2 requires these) ────────────────────────────
async function ensureTenantAndDB() {
  // Create default tenant if not exists
  try {
    await chromaPost('/tenants', { name: 'default_tenant' });
  } catch {}
  // Create default database if not exists
  try {
    await chromaPost('/tenants/default_tenant/databases', { name: 'default_database' });
  } catch {}
}

// ── Get or create collection via REST ─────────────────────────────────────
async function getOrCreateCollection(subjectId) {
  await ensureTenantAndDB();
  const name = collectionName(subjectId);
  const basePath = '/tenants/default_tenant/databases/default_database/collections';

  // Try to get existing
  try {
    const existing = await chromaFetch(`${basePath}/${name}`);
    if (existing && existing.id) return existing;
  } catch {}

  // Create new
  try {
    const created = await chromaPost(basePath, {
      name,
      metadata: { subjectId: subjectId.toString() },
      get_or_create: true,
    });
    return created;
  } catch (err) {
    throw new Error(`Failed to get/create collection: ${err.message}`);
  }
}

// ── List collections ───────────────────────────────────────────────────────
async function listCollections() {
  try {
    await ensureTenantAndDB();
    const basePath = '/tenants/default_tenant/databases/default_database/collections';
    const result = await chromaFetch(basePath);
    return Array.isArray(result) ? result : [];
  } catch {
    return [];
  }
}

// ── Add documents to collection ────────────────────────────────────────────
async function addToCollection(collectionId, { ids, documents, metadatas, embeddings }) {
  const path = `/tenants/default_tenant/databases/default_database/collections/${collectionId}/add`;
  return chromaPost(path, { ids, documents, metadatas, embeddings });
}

// ── Query collection ───────────────────────────────────────────────────────
async function queryCollection(collectionId, { queryEmbeddings, nResults, include }) {
  const path = `/tenants/default_tenant/databases/default_database/collections/${collectionId}/query`;
  return chromaPost(path, {
    query_embeddings: queryEmbeddings,
    n_results: nResults,
    include: include || ['documents', 'metadatas', 'distances'],
  });
}

// ── Get docs from collection ───────────────────────────────────────────────
async function getFromCollection(collectionId, { where } = {}) {
  const path = `/tenants/default_tenant/databases/default_database/collections/${collectionId}/get`;
  return chromaPost(path, { where });
}

// ── Delete docs from collection ────────────────────────────────────────────
async function deleteFromCollection(collectionId, { ids }) {
  const path = `/tenants/default_tenant/databases/default_database/collections/${collectionId}/delete`;
  return chromaPost(path, { ids });
}

// ── Count docs in collection ───────────────────────────────────────────────
async function countInCollection(collectionId) {
  const path = `/tenants/default_tenant/databases/default_database/collections/${collectionId}/count`;
  const res = await fetch(`${CHROMA_URL}/api/v2${path}`);
  if (!res.ok) return 0;
  const data = await res.json();
  return typeof data === 'number' ? data : 0;
}

// ── PUBLIC: Embed and store a document ────────────────────────────────────
export async function embedDocument({ subjectId, uploadId, text, filename }) {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: CHUNK_SIZE,
    chunkOverlap: CHUNK_OVERLAP,
  });

  const docs = await splitter.createDocuments([text]);

  const collection = await getOrCreateCollection(subjectId);
  const collectionId = collection.id || collection.name;

  const ids        = docs.map((_, i) => `${uploadId}_chunk_${i}`);
  const documents  = docs.map(d => d.pageContent);
  const metadatas  = docs.map((_, i) => ({
    uploadId:   uploadId.toString(),
    filename,
    chunkIndex: String(i),
  }));

  const embeddings = await embedTexts(documents);

  await addToCollection(collectionId, { ids, documents, metadatas, embeddings });

  return docs.length;
}

// ── PUBLIC: Delete document chunks ────────────────────────────────────────
export async function deleteDocumentChunks({ subjectId, uploadId }) {
  try {
    const collection   = await getOrCreateCollection(subjectId);
    const collectionId = collection.id || collection.name;
    const results      = await getFromCollection(collectionId, {
      where: { uploadId: uploadId.toString() },
    });
    if (results.ids && results.ids.length > 0) {
      await deleteFromCollection(collectionId, { ids: results.ids });
    }
  } catch (err) {
    console.error('deleteDocumentChunks error:', err.message);
  }
}

// ── PUBLIC: Query relevant chunks ─────────────────────────────────────────
export async function queryRelevantChunks({ subjectId, query }) {
  try {
    const colName     = collectionName(subjectId);
    const collections = await listCollections();
    const exists      = collections.some(c =>
      typeof c === 'string' ? c === colName : (c.name === colName)
    );
    if (!exists) return [];

    const collection   = await getOrCreateCollection(subjectId);
    const collectionId = collection.id || collection.name;
    const count        = await countInCollection(collectionId);
    if (count === 0) return [];

    const queryEmbedding = await embedTexts([query]);

    const results = await queryCollection(collectionId, {
      queryEmbeddings: queryEmbedding,
      nResults: Math.min(TOP_K, count),
      include: ['documents', 'metadatas', 'distances'],
    });

    if (!results.documents?.[0]) return [];

    return results.documents[0].map((doc, i) => ({
      content:    doc,
      filename:   results.metadatas[0][i]?.filename || 'unknown',
      chunkIndex: results.metadatas[0][i]?.chunkIndex ?? i,
      score:      results.distances[0][i],
    }));
  } catch (err) {
    console.error('queryRelevantChunks error:', err.message);
    return [];
  }
}

// ── PUBLIC: Check if subject has embeddings ────────────────────────────────
export async function subjectHasEmbeddings(subjectId) {
  try {
    const colName     = collectionName(subjectId);
    const collections = await listCollections();
    const exists      = collections.some(c =>
      typeof c === 'string' ? c === colName : (c.name === colName)
    );
    if (!exists) return false;

    const collection   = await getOrCreateCollection(subjectId);
    const collectionId = collection.id || collection.name;
    const count        = await countInCollection(collectionId);
    return count > 0;
  } catch {
    return false;
  }
}