import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      maxlength: [50, 'Subject name cannot exceed 50 characters'],
    },
    color: { type: String, required: true, default: '#7c6ef7' },
    icon:  { type: String, default: 'bi-book' },
  },
  { timestamps: true }
);

export default mongoose.model('Subject', subjectSchema);