const mongoose = require('mongoose');
const { Schema } = mongoose;

const studySessionSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
  topic: { type: String, trim: true, maxlength: 100, default: '' },
  durationMin: { type: Number, required: true, min: [0, 'Duration cannot be negative'] },
  startedAt: { type: Date, required: true },
  endedAt: { type: Date, required: true },
  completed: { type: Boolean, default: true }, // false when the host stopped the timer early
});

// Leaderboard: match by room + recent endedAt. History: match by user, newest first.
studySessionSchema.index({ room: 1, endedAt: -1 });
studySessionSchema.index({ user: 1, endedAt: -1 });

module.exports = mongoose.model('StudySession', studySessionSchema);
