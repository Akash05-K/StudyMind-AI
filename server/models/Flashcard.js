import mongoose from 'mongoose';

const flashcardSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subjectId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    front:        { type: String, required: true, trim: true },
    back:         { type: String, required: true, trim: true },
    difficulty:   { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
    lastReviewed: { type: Date, default: null },
    nextReview:   { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model('Flashcard', flashcardSchema);