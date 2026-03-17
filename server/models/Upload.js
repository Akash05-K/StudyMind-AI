import mongoose from 'mongoose';

const uploadSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subjectId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    filename:     { type: String, required: true },
    originalName: { type: String, required: true },
    filePath:     { type: String, required: true },
    pageCount:    { type: Number, default: 0 },
    fileSize:     { type: Number, default: 0 },
    fileType:     { type: String, default: 'pdf' },
    embedded:     { type: Boolean, default: false },
    chunkCount:   { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Upload', uploadSchema);