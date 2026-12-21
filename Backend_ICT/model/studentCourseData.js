const mongoose = require('mongoose');

module.exports = mongoose.model(
  'studentCourse',
  new mongoose.Schema(
    {
      s_id: { type: String, unique: true, required: true },
      identityReview: Boolean,
      legacyHistory: Boolean,
      s_name: String,
      s_course: String,
      s_startdate: String,
      s_mentor: String,
      teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'Signup', index: true },
      s_grade: String,
      s_exitscore: { type: Number, min: 0, max: 100 },
      verifiedAt: Date,
      verifiedBy: String,
      certificate: { type: Buffer, select: false },
      certificateDate: Date,
    },
    { timestamps: true }
  )
);
