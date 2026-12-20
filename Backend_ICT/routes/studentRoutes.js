const router = require('express').Router();
const Assignment = require('../model/studentsWithProjectData');
const Available = require('../model/availableProjectData');
const Course = require('../model/studentCourseData');
const { check, field } = require('../lib/validation');
const { courseView, getCourse, assignmentFor, getProject, records } = require('../lib/academics');
const { uploadMB } = require('../lib/uploads');

router.get('/me', async (req, res) => {
  const { email } = req.user;
  const [student, assignment] = await Promise.all([getCourse(email), assignmentFor(email)]);
  const [projects, history] = await Promise.all([
    assignment ? [] : Available.find({ course: student.s_course }).lean(),
    records(email, assignment),
  ]);
  res.json({ student: courseView(student), assignment, projects, ...history, uploadMB });
});

router.post('/select-project', async (req, res) => {
  const student = await getCourse(req.user.email);
  check(
    student.verifiedAt && student.s_exitscore > 50,
    'A verified exit score above 50 is required.',
    403
  );
  const pid = field(req.body.project, 'project');
  const project = await Available.findOne({ id: pid, course: student.s_course });
  check(project, 'This project is unavailable for your course.', 404);
  const previous = await Assignment.findOneAndUpdate(
    { sp_id: student.s_id },
    { $setOnInsert: { sp_name: req.user.name, p_id: pid, p_name: project.name, start_date: new Date() } },
    { upsert: true, returnDocument: 'before' }
  );
  check(!previous, 'You already have an assigned project.', 409);
  res.status(201).json({ message: 'Project selected.' });
});

router.get('/projects/:id', async (req, res) => {
  const [course, assignment] = await Promise.all([
    getCourse(req.user.email),
    assignmentFor(req.user.email),
  ]);
  const selected = assignment?.p_id === req.params.id;
  check(
    selected || (await Available.exists({ id: req.params.id, course: course.s_course })),
    'Project unavailable.',
    404
  );
  const project = await getProject(req.params.id, selected ? undefined : course.s_course);
  check(project, 'Project unavailable.', 404);
  res.json({
    project,
    selected,
    eligible: !assignment && !!course.verifiedAt && course.s_exitscore > 50,
  });
});

router.get('/certificate', async (req, res) => {
  const course = await Course.findOne({ s_id: req.user.email }).select('+certificate');
  check(course?.certificate, 'No certificate has been issued yet.', 404);
  res.attachment('Chandni-Academy-certificate.pdf').send(course.certificate);
});
router.post('/updates/read', async (req, res) => {
  req.user.lastSeenUpdates = new Date();
  await req.user.save();
  res.json({ lastSeenUpdates: req.user.lastSeenUpdates });
});

module.exports = router;
