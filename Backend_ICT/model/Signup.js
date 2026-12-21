const mongoose = require('mongoose');

module.exports = mongoose.model(
  'Signup',
  new mongoose.Schema(
    {
      name: String,
      email: { type: String, required: true, lowercase: true, trim: true, unique: true },
      password: { type: String, required: true, select: false },
      phone: String,
      batch: String,
      role: { type: String, enum: ['student', 'applicant', 'teacher', 'staff'], default: 'student' },
      sessionVersion: { type: Number, default: 0 },
      identityReview: Boolean,
      resetDigest: { type: String, select: false },
      resetExpires: Date,
      lastSeenUpdates: Date,
    },
    { timestamps: true }
  )
);
