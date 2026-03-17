import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  question:    { type: String, required: true },
  options:     [{ type: String }],
  correct:     { type: Number, required: true },
  explanation: { type: String, default: '' },
});

const quizSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subjectId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    questions:      [questionSchema],
    score:          { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 0 },
    timeTaken:      { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Quiz', quizSchema);