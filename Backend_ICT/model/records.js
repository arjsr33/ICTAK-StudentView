const mongoose = require('mongoose');
const { Schema } = mongoose;

// Keep file data and its receipt in one atomic write. Each revision is a new document.
const work = new Schema(
  {
    student: { type: String, required: true },
    project: { type: String, required: true },
    task: { type: String, required: true },
    links: String,
    comments: String,
    filename: String,
    bytes: Number,
    attachment: { type: Buffer, select: false },
    marks: { type: Number, min: 0, max: 100 },
    feedback: String,
    reviewedAt: Date,
    reviewedBy: String,
  },
  { timestamps: true }
);
work.index({ student: 1, project: 1, createdAt: -1 });
const enquiry = new Schema(
  {
    name: String,
    email: String,
    phone: String,
    subject: String,
    message: String,
    handled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

exports.Work = mongoose.model('SubmissionVersion', work);
exports.Enquiry = mongoose.model('Enquiry', enquiry);
