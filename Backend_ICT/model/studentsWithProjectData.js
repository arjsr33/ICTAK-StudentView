const mongoose = require('mongoose');

module.exports = mongoose.model(
  'studentsWithProject',
  new mongoose.Schema({
    sp_id: { type: String, unique: true, required: true },
    sp_name: String,
    p_id: String,
    p_name: String,
    start_date: { type: Date, default: Date.now },
  })
);
