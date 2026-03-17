import mongoose from 'mongoose';

const progressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subjectId:           { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    date:                { type: Date, default: Date.now },
    chatsCount:          { type: Number, default: 0 },
    quizScore:           { type: Number, default: 0 },
    flashcardsReviewed:  { type: Number, default: 0 },
    studyMinutes:        { type: Number, default: 0 },
    weakTopics:          [{ type: String }],
  },
  { timestamps: true }
);

export default mongoose.model('Progress', progressSchema);