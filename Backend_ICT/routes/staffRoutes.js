const router = require('express').Router();
const Course = require('../model/studentCourseData');
const Signup = require('../model/Signup');
const { Work, Enquiry } = require('../model/records');
const { check, field, score, id } = require('../lib/validation');
const { assignmentFor, courseView, records } = require('../lib/academics');
const { staffOnly } = require('../middleware/authenticateToken');
const { classroom, scope, teacherList } = require('../lib/classroom');
const { receive, validateFile } = require('../lib/uploads');

router.get('/', async (req, res) => {
  const admin = req.user.role === 'staff';
  const [students, enquiries, teachers, requests] = await Promise.all([
    Course.find(scope(req.user)).sort({ verifiedAt: 1, s_name: 1 }).lean().then(classroom),
    admin ? Enquiry.find().sort({ handled: 1, createdAt: -1 }) : [],
    admin ? teacherList() : [],
    admin
      ? Signup.find({ role: 'applicant' }).select('name email createdAt').sort({ createdAt: 1 }).lean()
      : [],
  ]);
  res.json({ students, enquiries, teachers, requests });
});

async function student(req) {
  const row = await Course.findOne({ _id: id(req.params.id), ...scope(req.user) });
  check(row, 'Student not found.', 404);
  check(req.method === 'GET' || !row.identityReview, 'Resolve the student identity first.', 409);
  return row;
}

router.get('/students/:id', async (req, res) => {
  const row = await student(req);
  const [assignment, [summary], teachers] = await Promise.all([
    assignmentFor(row.s_id),
    classroom([row]),
    req.user.role === 'staff' ? teacherList() : [],
  ]);
  check(summary, 'Student not found.', 404);
  let history;
  if (req.user.role === 'staff' && row.legacyHistory) {
    const filter = { lookupEmail: row.s_id };
    const [accounts, courses] = await Promise.all([
      Course.db.collection('legacyregistrations').find(filter, {
        projection: { name: 1, email: 1, batch: 1, phone: 1 },
      }).sort({ _id: 1 }).toArray(),
      Course.db.collection('legacyenrolments').find(filter, {
        projection: { s_name: 1, s_course: 1, s_grade: 1, s_exitscore: 1, s_startdate: 1, s_mentor: 1 },
      }).sort({ _id: 1 }).toArray(),
    ]);
    history = { accounts, courses };
  }
  res.json({ student: summary, teachers, assignment, history, ...(await records(row.s_id, assignment)) });
});

router.put('/students/:id/teacher', staffOnly, async (req, res) => {
  const row = await student(req);
  if (req.body.teacherId === null) {
    row.teacherId = undefined;
  } else {
    const teacher = await Signup.findOne({ _id: id(req.body.teacherId), role: 'teacher' });
    check(teacher && teacher.email !== row.s_id, 'Choose an active teacher.');
    row.teacherId = teacher._id;
  }
  await row.save();
  res.sendStatus(204);
});

// Teacher requests are separate from student enrolments. Every role change ends old sessions.
router.put('/teachers/:id', staffOnly, async (req, res) => {
  const grant = req.body.enabled;
  check(typeof grant === 'boolean' && req.body.confirmed === true, 'Confirm the access change.');
  const account = await Signup.findOne({ _id: id(req.params.id), role: grant ? 'applicant' : 'teacher' });
  check(account && account.email === req.body.email, 'Check the registered email and account.', 409);
  check(!(await Course.exists({ teacherId: account._id })), 'Reassign students first.', 409);
  const result = await Signup.updateOne(
    { _id: account._id, role: account.role },
    { $set: { role: grant ? 'teacher' : 'applicant' }, $inc: { sessionVersion: 1 } }
  );
  check(result.modifiedCount === 1, 'Access changed. Refresh the page.', 409);
  res.sendStatus(204);
});

router.put('/students/:id', staffOnly, async (req, res) => {
  const row = await student(req);
  check(row.s_id !== req.user.email, 'Ask another reviewer to verify your enrolment.', 403);
  const course = field(req.body.course, 'course');
  const start = field(req.body.start, 'start date');
  check(
    /^\d{4}-\d{2}-\d{2}$/.test(start) &&
      Number.isFinite(Date.parse(start)) &&
      new Date(start).toISOString().slice(0, 10) === start,
    'Enter a valid start date.'
  );
  if (row.s_course !== course) {
    check(!(await assignmentFor(row.s_id)), 'Cannot change course after project assignment.', 409);
  }
  row.s_course = course;
  row.s_startdate = start;
  row.s_mentor = field(req.body.mentor, 'mentor');
  row.s_exitscore = score(req.body.score);
  row.s_grade = field(req.body.grade, 'grade', 20, true);
  row.verifiedAt = new Date();
  row.verifiedBy = req.user.email;
  await row.save();
  res.json(courseView(row));
});
router.put('/work/:id', async (req, res) => {
  const work = await Work.findById(id(req.params.id));
  check(
    work &&
      work.student !== req.user.email &&
      (await Course.exists({ s_id: work.student, ...scope(req.user), identityReview: { $ne: true } })),
    'Work unavailable for review.',
    403
  );
  work.marks = score(req.body.marks);
  work.feedback = field(req.body.feedback, 'feedback', 3000);
  work.reviewedAt = new Date();
  work.reviewedBy = req.user.email;
  await work.save();
  res.json({ message: 'Review saved.' });
});
router.post('/students/:id/certificate', staffOnly, receive, async (req, res) => {
  const row = await student(req);
  check(
    row.s_id !== req.user.email && row.verifiedAt,
    'Verify this student before issuing a certificate.',
    403
  );
  check(req.file, 'Choose a certificate.');
  validateFile(req.file, true);
  row.certificate = req.file.buffer;
  row.certificateDate = new Date();
  await row.save();
  res.sendStatus(204);
});
router.patch('/enquiries/:id', staffOnly, async (req, res) => {
  const entry = await Enquiry.findByIdAndUpdate(id(req.params.id), { handled: true });
  check(entry, 'Enquiry not found.', 404);
  res.sendStatus(204);
});
module.exports = router;
