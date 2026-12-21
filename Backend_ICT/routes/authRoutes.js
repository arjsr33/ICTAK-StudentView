const router = require('express').Router();
const bcrypt = require('bcrypt');
const crypto = require('node:crypto');
const { rateLimit } = require('express-rate-limit');
const Signup = require('../model/Signup');
const Course = require('../model/studentCourseData');
const { check, field, email, phone } = require('../lib/validation');
const { authenticateToken, startSession, clearSession } = require('../middleware/authenticateToken');
const { requireDatabase } = require('../middleware/database');

const limit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  skipSuccessfulRequests: true,
  message: { message: 'Too many attempts. Please try again later.' },
});
const recoveryLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 6,
  message: { message: 'Please wait before requesting another link.' },
});

const profile = ({ name, email, phone, batch, role, lastSeenUpdates }) => ({
  name,
  email,
  phone,
  batch,
  role,
  lastSeenUpdates,
});
const digest = (token) => crypto.createHash('sha256').update(token).digest('hex');
function password(value) {
  check(
    typeof value === 'string' && value.length >= 10 && Buffer.byteLength(value) <= 72,
    'Use at least 10 characters and at most 72 bytes for your password.'
  );
  return value;
}

async function register(req, res, teacherRequest) {
  const address = email(req.body.email);
  const name = field(req.body.name, 'name', 80);
  const batch = teacherRequest ? undefined : field(req.body.batch, 'course or batch');
  const number = phone(req.body.phone);
  check(req.body.accepted === true, 'Accept the terms before registering.');
  check(!(await Signup.exists({ email: address })), 'Email already registered. Sign in instead.', 409);
  check(
    !(await Course.exists({ s_id: address })),
    'Contact student support to restore your existing account.',
    409
  );
  const hash = await bcrypt.hash(password(req.body.password), 12);
  const account = await Signup.create({
    name,
    email: address,
    phone: number,
    password: hash,
    batch,
    role: teacherRequest ? 'applicant' : 'student',
  });
  if (teacherRequest) {
    return res.status(201).json({
      message:
        'Teacher access requested. An administrator must verify your account before you can sign in.',
    });
  }
  try {
    await Course.create({ s_id: address, s_name: name, s_course: batch });
  } catch (error) {
    await Signup.deleteOne({ _id: account._id });
    throw error;
  }
  startSession(account, res);
  res.status(201).json(profile(account));
}
router.post('/register', limit, requireDatabase, (req, res) => register(req, res, false));
router.post('/teacher-request', limit, requireDatabase, (req, res) => register(req, res, true));

router.post('/login', limit, requireDatabase, async (req, res) => {
  const user = await Signup.findOne({ email: email(req.body.email) }).select('+password');
  check(
    typeof req.body.password === 'string' &&
      user &&
      !user.identityReview &&
      (await bcrypt.compare(req.body.password, user.password)),
    'Incorrect email or password.',
    401
  );
  check(user.role !== 'applicant', 'Teacher access requires administrator approval.', 403);
  startSession(user, res);
  res.json(profile(user));
});

router.get(
  '/session',
  (req, res, next) => {
    if (!req.cookies.ictak_session) return res.json(null);
    return authenticateToken(req, res, next);
  },
  (req, res) => res.json(profile(req.user))
);
router.get('/me', authenticateToken, (req, res) => res.json(profile(req.user)));
router.post('/logout', (req, res) => {
  clearSession(res);
  res.sendStatus(204);
});
router.patch('/me', authenticateToken, async (req, res) => {
  req.user.name = field(req.body.name, 'name', 80);
  req.user.phone = phone(req.body.phone);
  await req.user.save();
  await Course.updateOne({ s_id: req.user.email }, { s_name: req.user.name });
  res.json(profile(req.user));
});

router.post('/forgot-password', recoveryLimit, requireDatabase, async (req, res) => {
  const address = email(req.body.email);
  check(req.app.locals.sendRecovery, 'Email recovery is unavailable. Contact student support.', 503);
  const token = crypto.randomBytes(32).toString('hex');
  const user = await Signup.findOneAndUpdate(
    { email: address, identityReview: { $ne: true } },
    {
      resetDigest: digest(token),
      resetExpires: new Date(Date.now() + 30 * 60000),
    }
  );
  if (user) {
    const url = req.app.locals.origin + '/reset-password#' + token;
    try {
      await req.app.locals.sendRecovery(address, url);
    } catch {
      // A concurrent request may have issued a newer token. Only revoke this one.
      await Signup.updateOne(
        { _id: user._id, resetDigest: digest(token) },
        { $unset: { resetDigest: 1, resetExpires: 1 } }
      );
      console.error('Password recovery email delivery failed.');
    }
  }
  res.json({ message: 'If you have an account, check your email for a link valid for 30 minutes.' });
});

router.post('/reset-password', limit, requireDatabase, async (req, res) => {
  const token = field(req.body.token, 'recovery link', 64);
  const hash = await bcrypt.hash(password(req.body.password), 12);
  const user = await Signup.findOneAndUpdate(
    {
      resetDigest: digest(token),
      resetExpires: { $gt: new Date() },
      identityReview: { $ne: true },
    },
    { $set: { password: hash }, $inc: { sessionVersion: 1 }, $unset: { resetDigest: 1, resetExpires: 1 } }
  );
  check(user, 'This link is invalid or expired. Request a new link.');
  clearSession(res);
  res.sendStatus(204);
});

module.exports = router;
