import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import Upload from '../models/Upload.js';
import { protect } from '../middleware/auth.js';
import { embedDocument, deleteDocumentChunks, checkChroma } from '../utils/ragPipeline.js';

const require = createRequire(import.meta.url);

// Load pdf-parse safely
let pdfParse = null;
try {
  const mod = require('pdf-parse');
  pdfParse = typeof mod === 'function' ? mod
    : typeof mod.default === 'function' ? mod.default
    : Object.values(mod).find(v => typeof v === 'function') || null;
  console.log('✅ pdf-parse loaded, type:', typeof pdfParse);
} catch (e) {
  console.error('❌ pdf-parse load error:', e.message);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const router = express.Router();

// ── Multer config ──────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '_' + Math.round(Math.random() * 1e6);
    cb(null, unique + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.pdf', '.txt'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) cb(null, true);
  else cb(new Error('Only PDF and TXT files are allowed'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
});

// ── GET /api/upload/health (public) ───────────────────────────────────────
router.get('/health', async (req, res) => {
  const chromaOk = await checkChroma();
  res.json({ success: true, data: { chromaRunning: chromaOk } });
});

// ── All routes below require auth ──────────────────────────────────────────
router.use(protect);

// ── GET /api/upload/:subjectId ─────────────────────────────────────────────
router.get('/:subjectId', async (req, res, next) => {
  try {
    const files = await Upload.find({
      userId: req.user._id,
      subjectId: req.params.subjectId,
    }).sort({ createdAt: -1 });
    res.json({ success: true, message: 'Files fetched', data: files });
  } catch (err) { next(err); }
});

// ── POST /api/upload ───────────────────────────────────────────────────────
router.post('/', upload.single('file'), async (req, res, next) => {
  if (!req.file)
    return res.status(400).json({ success: false, message: 'No file uploaded', data: null });

  const { subjectId } = req.body;
  if (!subjectId) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ success: false, message: 'subjectId is required', data: null });
  }

  let uploadDoc;
  try {
    uploadDoc = await Upload.create({
      userId:       req.user._id,
      subjectId,
      filename:     req.file.filename,
      originalName: req.file.originalname,
      filePath:     req.file.path,
      fileSize:     req.file.size,
      fileType:     path.extname(req.file.originalname).slice(1).toLowerCase(),
      embedded:     false,
    });

    let text = '';
    let pageCount = 0;
    const isPDF = req.file.originalname.toLowerCase().endsWith('.pdf');

    if (isPDF) {
      if (!pdfParse) throw new Error('pdf-parse is not loaded. Restart the server.');
      const buffer = fs.readFileSync(req.file.path);
      const parsed = await pdfParse(buffer);
      text      = parsed.text;
      pageCount = parsed.numpages;
    } else {
      text      = fs.readFileSync(req.file.path, 'utf-8');
      pageCount = 1;
    }

    uploadDoc.pageCount = pageCount;
    await uploadDoc.save();

    if (!text || text.trim().length < 10) {
      return res.json({
        success: true,
        message: 'File uploaded but no text could be extracted',
        data: uploadDoc,
      });
    }

    const chunkCount = await embedDocument({
      subjectId,
      uploadId: uploadDoc._id.toString(),
      text,
      filename: req.file.originalname,
    });

    uploadDoc.embedded   = true;
    uploadDoc.chunkCount = chunkCount;
    await uploadDoc.save();

    res.status(201).json({
      success: true,
      message: `File uploaded and embedded into ${chunkCount} chunks`,
      data: uploadDoc,
    });
  } catch (err) {
    if (uploadDoc) {
      uploadDoc.embedded = false;
      await uploadDoc.save();
    }
    console.error('Upload error:', err.message);
    next(err);
  }
});

// ── DELETE /api/upload/:id ─────────────────────────────────────────────────
router.delete('/:id', async (req, res, next) => {
  try {
    const uploadDoc = await Upload.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!uploadDoc)
      return res.status(404).json({ success: false, message: 'File not found', data: null });

    await deleteDocumentChunks({
      subjectId: uploadDoc.subjectId.toString(),
      uploadId:  uploadDoc._id.toString(),
    });

    if (fs.existsSync(uploadDoc.filePath)) {
      fs.unlinkSync(uploadDoc.filePath);
    }

    await Upload.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'File deleted', data: null });
  } catch (err) { next(err); }
});

export default router;
