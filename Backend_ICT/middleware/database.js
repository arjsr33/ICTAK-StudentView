const connectDB = require('../db/dbConnect');
const { check } = require('../lib/validation');

async function ensureDatabase() {
  try {
    await connectDB();
  } catch {
    check(false, 'Service temporarily unavailable. Please try again later.', 503);
  }
}

async function requireDatabase(req, res, next) {
  await ensureDatabase();
  next();
}

module.exports = { ensureDatabase, requireDatabase };
