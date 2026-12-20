const router = require('express').Router();
const Discussion = require('../model/discussion');
const { getCourse } = require('../lib/academics');
const { check, field, id } = require('../lib/validation');

router.use(async (req, res, next) => {
  const student = await getCourse(req.user.email);
  check(student.verifiedAt, 'Course verification required to join this discussion.', 403);
  req.batch = student.s_course;
  next();
});

function canEdit(question, user) {
  return question.authorId === String(user._id) || user.role === 'staff';
}
router.get('/', async (req, res) => {
  const forum = await Discussion.findOne({ batch: req.batch });
  res.json(
    (forum?.questions || [])
      .map((q) => ({
        id: q._id,
        author: q.author || 'Student',
        text: q.question,
        createdAt: q.createdAt,
        resolved: !!q.resolved,
        editable: canEdit(q, req.user),
        replies: [
          ...q.answers.map((text) => ({ text, author: 'Student' })),
          ...q.replies.map(({ text, author, createdAt }) => ({ text, author, createdAt })),
        ],
      }))
      .reverse()
  );
});
router.post('/', async (req, res) => {
  const question = {
    question: field(req.body.text, 'question', 1500),
    authorId: String(req.user._id),
    author: req.user.name,
    resolved: false,
  };
  await Discussion.updateOne(
    { batch: req.batch },
    {
      $push: { questions: question },
      $inc: { __v: 1 },
    },
    { upsert: true }
  );
  res.sendStatus(201);
});
router.use('/:id', async (req, res, next) => {
  req.forum = await Discussion.findOne({ batch: req.batch });
  req.question = req.forum?.questions.id(id(req.params.id));
  check(req.question, 'Question not found.', 404);
  next();
});
router.post('/:id/replies', async (req, res) => {
  req.question.replies.push({
    text: field(req.body.text, 'reply', 1500),
    author: req.user.name,
    authorId: String(req.user._id),
    createdAt: new Date(),
  });
  await req.forum.save();
  res.sendStatus(201);
});
router.patch('/:id', async (req, res) => {
  check(canEdit(req.question, req.user), 'Only the author can edit this question.', 403);
  if (typeof req.body.resolved === 'boolean') req.question.resolved = req.body.resolved;
  else req.question.question = field(req.body.text, 'question', 1500);
  await req.forum.save();
  res.sendStatus(204);
});
router.delete('/:id', async (req, res) => {
  check(canEdit(req.question, req.user), 'Only the author can delete this question.', 403);
  req.question.deleteOne();
  await req.forum.save();
  res.sendStatus(204);
});
module.exports = router;
