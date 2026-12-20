const mongoose = require('mongoose');

let pending;
module.exports = function connectDB() {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose);
  if (!process.env.MONGODB_URL) throw new Error('Set MONGODB_URL before starting the API.');
  pending ??= mongoose
    .connect(process.env.MONGODB_URL, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      autoIndex: process.env.NODE_ENV !== 'production',
    })
    .finally(() => {
      pending = undefined;
    });
  return pending;
};
