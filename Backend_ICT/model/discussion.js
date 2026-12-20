const mongoose = require('mongoose');

// Retain historical string answers. New replies carry the author and creation date.
const question = new mongoose.Schema(
  {
    question: String,
    author: String,
    authorId: String,
    resolved: Boolean,
    answers: [String],
    replies: [{ text: String, author: String, authorId: String, createdAt: Date }],
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  'discussion',
  new mongoose.Schema(
    {
      batch: { type: String, unique: true },
      questions: [question],
    },
    { optimisticConcurrency: true }
  )
);
