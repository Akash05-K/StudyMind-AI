import express from 'express';
import Subject from '../models/Subject.js';
import Session from '../models/Session.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.post('/', async (req, res, next) => {
  try {
    const { name, color, icon } = req.body;
    if (!name)
      return res.status(400).json({ success: false, message: 'Name is required', data: null });
    const subject = await Subject.create({ userId: req.user._id, name, color, icon });
    res.status(201).json({ success: true, message: 'Subject created', data: subject });
  } catch (err) { next(err); }
});

router.get('/', async (req, res, next) => {
  try {
    const subjects = await Subject.find({ userId: req.user._id }).sort({ createdAt: -1 });
    const subjectsWithCount = await Promise.all(
      subjects.map(async (subject) => {
        const chatCount = await Session.countDocuments({ userId: req.user._id, subjectId: subject._id });
        return { ...subject.toObject(), chatCount };
      })
    );
    res.json({ success: true, message: 'Subjects fetched', data: subjectsWithCount });
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { name, color, icon } = req.body;
    const subject = await Subject.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { name, color, icon },
      { new: true, runValidators: true }
    );
    if (!subject)
      return res.status(404).json({ success: false, message: 'Subject not found', data: null });
    res.json({ success: true, message: 'Subject updated', data: subject });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const subject = await Subject.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!subject)
      return res.status(404).json({ success: false, message: 'Subject not found', data: null });
    await Session.deleteMany({ userId: req.user._id, subjectId: req.params.id });
    res.json({ success: true, message: 'Subject deleted', data: null });
  } catch (err) { next(err); }
});

export default router;