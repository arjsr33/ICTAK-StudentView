const Assignment = require('../model/studentsWithProjectData');
const Discussion = require('../model/discussion');
const Weekly = require('../model/weeklySubmissionData');
const Final = require('../model/projectSubmissionData');
const Signup = require('../model/Signup');
const { Work } = require('../model/records');
const { courseView, timetable } = require('./academics');

// A mentor's display name is editable. Only an explicit account assignment grants access.
function scope(user) {
  return user.role === 'staff' ? {} : { teacherId: user._id, identityReview: { $ne: true } };
}

function teacherList() {
  return Signup.find({ role: 'teacher' }).select('name email').sort({ name: 1 }).lean();
}

async function classroom(courses) {
  if (!courses.length) return [];
  const emails = courses.map((c) => c.s_id);
  const [users, assignments, work, weekly, final] = await Promise.all([
    Signup.find({ email: { $in: emails } })
      .select('email role createdAt')
      .lean(),
    Assignment.find({ sp_id: { $in: emails } }).lean(),
    Work.find({ student: { $in: emails } })
      .select('student project task createdAt marks')
      .sort({ createdAt: 1, _id: 1 })
      .lean(),
    Weekly.find({ s_id: { $in: emails } })
      .select('s_id week')
      .lean(),
    Final.find({ s_id: { $in: emails } })
      .select('s_id')
      .lean(),
  ]);
  const byEmail = new Map(users.map((u) => [u.email, u]));
  const projects = new Map(assignments.map((a) => [a.sp_id, a]));
  const members = new Map();
  const authors = new Map();
  for (const course of courses) {
    const email = course.s_id;
    const user = byEmail.get(email);
    if (user?.role && user.role !== 'student') continue;
    const project = projects.get(email);
    const row = {
      ...courseView(course),
      teacherId: course.teacherId || null,
      account: user?._id,
      project: project?.p_name,
      submitted: new Set(),
      activity: [],
    };
    members.set(email, row);
    if (user) authors.set(String(user._id), row);
    if (user?.createdAt) row.activity.push({ type: 'registration', at: user.createdAt });
    if (project?.start_date) {
      row.activity.push({ type: 'project', at: project.start_date, detail: project.p_name });
    }
  }
  // Only authors identified by a stored user ID are attributed to a student.
  const ids = Array.from(authors.keys());
  const forums = await Discussion.find({
    $or: [{ 'questions.authorId': { $in: ids } }, { 'questions.replies.authorId': { $in: ids } }],
  })
    .select('questions.authorId questions.question questions.createdAt questions.replies')
    .lean();
  for (const forum of forums) {
    for (const question of forum.questions) {
      if (question.createdAt)
        authors.get(question.authorId)?.activity.push({
          type: 'question',
          at: question.createdAt,
          detail: question.question,
        });
      for (const reply of question.replies || []) {
        if (reply.createdAt)
          authors.get(reply.authorId)?.activity.push({
            type: 'reply',
            at: reply.createdAt,
            detail: reply.text,
          });
      }
    }
  }
  // Older documents count towards progress but have no trustworthy submission date.
  for (const item of weekly) members.get(item.s_id)?.submitted.add('week-' + item.week);
  for (const item of final) members.get(item.s_id)?.submitted.add('final');
  for (const item of work) {
    const row = members.get(item.student);
    if (!row || item.project !== projects.get(item.student)?.p_id) continue;
    row.activity.push({
      type: row.submitted.has(item.task) ? 'revision' : 'submission',
      at: item.createdAt,
      task: item.task,
      work: item._id,
      pending: item.marks == null,
    });
    row.submitted.add(item.task);
  }
  const now = Date.now();
  return Array.from(members.values(), ({ submitted, ...row }) => {
    const project = projects.get(row.email);
    const tasks = project ? timetable(project.start_date, submitted.has('final'), now) : [];
    const overdue = tasks.filter((t) => !t.locked && t.dueAt < now && !submitted.has(t.key));
    const weeks = tasks.filter((t) => t.key.startsWith('week-') && submitted.has(t.key)).length;
    row.activity.sort((a, b) => b.at - a.at);
    return { ...row, weeks, overdue: overdue.map((t) => t.title) };
  });
}

module.exports = { classroom, scope, teacherList };
