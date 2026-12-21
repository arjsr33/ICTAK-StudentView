require('dotenv').config({ quiet: true });
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const helmet = require('helmet');
const multer = require('multer');
const { rateLimit } = require('express-rate-limit');
const connectDB = require('./db/dbConnect');
const { requireDatabase } = require('./middleware/database');
const { authenticateToken, studentOnly, reviewerOnly } = require('./middleware/authenticateToken');
const { field, email, phone, check } = require('./lib/validation');
const { Enquiry } = require('./model/records');
const { uploadMB } = require('./lib/uploads');

const app = express();
// Vercel supplies the client IP through its edge proxy. Keep local proxy trust disabled.
if (process.env.VERCEL === '1') app.set('trust proxy', 1);
app.locals.origin = new URL(process.env.FRONTEND_URL || 'http://localhost:5173').origin;
const sender = process.env.MAIL_FROM?.trim();
const smtp = process.env.SMTP_URL?.trim();
const gmailPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '');
if (sender && (smtp || gmailPassword)) {
  const transport = require('nodemailer').createTransport(smtp || {
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: sender, pass: gmailPassword },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  app.locals.sendRecovery = async (to, url) => {
    const result = await transport.sendMail({
      from: sender,
      to,
      subject: 'Reset your Chandni Academy password',
      text:
        'Open this link within 30 minutes to choose a new password.\n' +
        url +
        '\nIf you did not request this change, ignore this email.',
    });
    if (result.accepted?.length !== 1) throw new Error('Mail transport did not accept the recipient.');
    console.info('Password recovery email accepted by transport.');
  };
}

app.use(helmet());
app.use(cors({ origin: app.locals.origin, credentials: true }));
app.use(express.json({ limit: '32kb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    check(
      req.get('X-ICTAK-Request') === 'portal' &&
        (!req.get('origin') || req.get('origin') === app.locals.origin),
      'Invalid request origin.',
      403
    );
  }
  check(process.env.JWT_SECRET?.length >= 32, 'Service configuration incomplete.', 503);
  req.body ??= {};
  next();
});

app.get('/api/health', async (req, res) => {
  try {
    const { connection } = await connectDB();
    await connection.db.command({ ping: 1 });
    res.json({ ready: true });
  } catch {
    res.status(503).json({ ready: false });
  }
});
app.use('/api/auth', require('./routes/authRoutes'));
app.post(
  '/api/contact',
  rateLimit({
    limit: 10,
    windowMs: 900000,
    message: { message: 'Please wait before sending another message.' },
  }),
  requireDatabase,
  async (req, res) => {
    const body = req.body;
    const entry = await Enquiry.create({
      name: field(body.name, 'name', 80),
      email: email(body.email),
      phone: body.phone ? phone(body.phone) : '',
      subject: field(body.subject, 'subject'),
      message: field(body.message, 'message', 3000),
    });
    res.status(201).json({ receipt: entry._id });
  }
);
app.use('/api/students', authenticateToken, studentOnly, require('./routes/studentRoutes'));
app.use('/api/projects', authenticateToken, studentOnly, require('./routes/projectRoutes'));
app.use('/api/submissions', authenticateToken, require('./routes/submissionRoutes'));
app.use('/api/discussions', authenticateToken, studentOnly, require('./routes/discussionRoutes'));
app.use('/api/staff', authenticateToken, reviewerOnly, require('./routes/staffRoutes'));
app.use((req, res) => res.status(404).json({ message: 'Page not found.' }));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (req.path === '/api/health' && err.publicStatus === 503) {
    return res.status(503).json({ ready: false });
  }
  if (req.path === '/api/auth/session' && err.publicStatus === 401) {
    require('./middleware/authenticateToken').clearSession(res);
    return res.json(null);
  }
  if (err.publicStatus) return res.status(err.publicStatus).json({ message: err.message });
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ message: 'Choose one file up to ' + uploadMB + ' MB.' });
  }
  if (err.code === 11000 || err.name === 'VersionError') {
    return res.status(409).json({ message: 'The record changed. Refresh and try again.' });
  }
  if (err.status === 413 || err.status === 400)
    return res.status(err.status).json({ message: 'Check the request size and format.' });
  console.error('API error', err.name);
  res.status(500).json({ message: 'Unable to complete your request. Please try again.' });
});

if (require.main === module) {
  if (!(process.env.JWT_SECRET?.length >= 32)) throw new Error('Set JWT_SECRET to at least 32 characters.');
  connectDB()
    .then(() => {
      const port = Number(process.env.PORT || 5000);
      app.listen(port, process.env.HOST || '127.0.0.1', () =>
        console.log('Chandni Academy API ready on port', port)
      );
    })
    .catch(() => {
      console.error('Database connection failed. Check MONGODB_URL.');
      process.exitCode = 1;
    });
}
module.exports = app;
