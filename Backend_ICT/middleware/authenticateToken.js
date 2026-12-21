const jwt = require('jsonwebtoken');
const Signup = require('../model/Signup');
const { ensureDatabase } = require('./database');
const { check } = require('../lib/validation');

const cookie = 'ictak_session';
function options() {
  const cross = process.env.CROSS_SITE === 'true';
  return {
    httpOnly: true,
    secure: cross || process.env.NODE_ENV === 'production',
    sameSite: cross ? 'none' : 'lax',
    path: '/api',
  };
}
function startSession(user, res) {
  const token = jwt.sign({ sub: String(user._id), version: user.sessionVersion }, process.env.JWT_SECRET, {
    expiresIn: '12h',
    algorithm: 'HS256',
  });
  res.cookie(cookie, token, { ...options(), maxAge: 43200000 });
}
function clearSession(res) {
  res.clearCookie(cookie, options());
}
async function authenticateToken(req, res, next) {
  let payload;
  try {
    payload = jwt.verify(req.cookies[cookie], process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Please sign in to continue.' });
  }
  await ensureDatabase();
  const user = await Signup.findById(payload.sub);
  check(
    user && !user.identityReview && ['student', 'teacher', 'staff'].includes(user.role) &&
      user.sessionVersion === payload.version,
    'Please sign in again.',
    401
  );
  req.user = user;
  next();
}
function reviewerOnly(req, res, next) {
  check(['teacher', 'staff'].includes(req.user.role), 'Teacher or admin access required.', 403);
  next();
}
function studentOnly(req, res, next) {
  check(req.user.role === 'student', 'Student access required.', 403);
  next();
}
function staffOnly(req, res, next) {
  check(req.user.role === 'staff', 'Staff access required.', 403);
  next();
}
module.exports = { authenticateToken, reviewerOnly, studentOnly, staffOnly, startSession, clearSession };
