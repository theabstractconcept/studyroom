const mongoose = require('mongoose');
const { Schema } = mongoose;

const memberSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    studying: { type: String, trim: true, maxlength: [100, 'Keep it under 100 characters'], default: '' },
    joinedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const messageSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    name: String,
    text: { type: String, maxlength: 300 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const roomSchema = new Schema(
  {
    name: { type: String, required: [true, 'Room name is required'], trim: true, minlength: 2, maxlength: 50 },
    code: { type: String, required: true, unique: true, uppercase: true }, // unique => index
    host: { type: Schema.Types.ObjectId, ref: 'User', required: true }, // relationship: Room -> User
    members: [memberSchema],
    timer: {
      status: { type: String, enum: ['idle', 'running'], default: 'idle' },
      startedAt: Date,
      endsAt: Date,
      durationMin: Number,
    },
    messages: [messageSchema], // last 50 only (capped with $slice)
  },
  { timestamps: true }
);

roomSchema.index({ host: 1 });
roomSchema.index({ 'members.user': 1 }); // fast "my rooms" lookup

module.exports = mongoose.model('Room', roomSchema);
