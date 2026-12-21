const router = require('express').Router();
const { studentOnly } = require('../middleware/authenticateToken');
const Course = require('../model/studentCourseData');
const { Work } = require('../model/records');
const { check, field, id } = require('../lib/validation');
const { assignmentFor, records } = require('../lib/academics');
const { receive, validateFile } = require('../lib/uploads');

router.post('/:task', studentOnly, receive, async (req, res) => {
  const student = req.user.email;
  const assignment = await assignmentFor(student);
  check(assignment, 'Select a project first.', 409);
  const { tasks } = await records(student, assignment);
  const task = tasks.find((t) => t.key === req.params.task);
  check(task && !task.locked, 'This submission is not open.', 403);
  const comments = field(req.body.comments, 'description', 3000, true);
  const links = field(req.body.links, 'links', 3000, true);
  check(links || req.file, 'Include a file or a link.');
  if (links) {
    for (const link of links.split(/\s+/)) {
      check(URL.canParse(link) && /^https?:\/\//i.test(link), 'Use full web links, one per line.');
    }
  }
  validateFile(req.file);
  const work = await Work.create({
    student,
    project: assignment.p_id,
    task: task.key,
    comments,
    links,
    filename: req.file?.originalname,
    bytes: req.file?.size,
    attachment: req.file?.buffer,
  });
  res.status(201).json({ receipt: work._id, createdAt: work.createdAt });
});

router.get('/:id/file', async (req, res) => {
  const query = { _id: id(req.params.id) };
  if (req.user.role !== 'staff') query.student = req.user.email;
  if (req.user.role === 'teacher') {
    query.student = {
      $in: await Course.distinct('s_id', { teacherId: req.user._id, identityReview: { $ne: true } }),
    };
  }
  const work = await Work.findOne(query).select('+attachment');
  check(work?.attachment, 'File unavailable.', 404);
  res.attachment(work.filename).type('application/octet-stream').send(work.attachment);
});

module.exports = router;
