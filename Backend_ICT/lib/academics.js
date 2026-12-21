const Course = require('../model/studentCourseData');
const Assignment = require('../model/studentsWithProjectData');
const Project = require('../model/projectData');
const Available = require('../model/availableProjectData');
const Weekly = require('../model/weeklySubmissionData');
const Final = require('../model/projectSubmissionData');
const { Work } = require('../model/records');
const { check } = require('./validation');

const day = 86400000;
function timetable(start, finalSubmitted, now = Date.now()) {
  const date = (n) => new Date(new Date(start).getTime() + n * day);
  return [
    ...[1, 2, 3, 4].map((week) => ['week-' + week, 'Week ' + week, week * 7, week * 7 + 7]),
    ['final', 'Final report', 28, 35],
    ['viva', 'Viva voce', 28, 42],
  ].map(([key, title, open, due]) => ({
    key,
    title,
    opensAt: date(open),
    dueAt: date(due),
    locked: now < date(open) || (key === 'viva' && !finalSubmitted),
  }));
}
function courseView(c) {
  if (!c) return null;
  const verified = Boolean(c.verifiedAt);
  return {
    id: c._id,
    identityReview: Boolean(c.identityReview),
    name: c.s_name,
    email: c.s_id,
    course: c.s_course,
    verifiedAt: c.verifiedAt,
    score: verified ? c.s_exitscore : null,
    grade: verified ? c.s_grade : null,
    mentor: verified ? c.s_mentor : null,
    start: verified ? c.s_startdate : null,
    certificateDate: c.certificateDate,
  };
}
async function getProject(id, course) {
  const query = { id, ...(course ? { course } : {}) };
  return (await Project.findOne(query).lean()) || (await Available.findOne(query).lean());
}
// Legacy records have no retrievable bytes. Preserve their marks and label them explicitly.
function legacy(row, task) {
  const numeric = row.mentormarks?.trim();
  return {
    _id: row._id,
    task,
    links: row.links,
    comments: row.comments,
    filename: row.files,
    legacy: true,
    marks: numeric && Number.isFinite(Number(numeric)) ? Number(numeric) : null,
    feedback: row.mentorcomments === 'Yet to be graded' ? '' : row.mentorcomments,
  };
}
async function records(email, assignment) {
  if (!assignment) return { work: [], tasks: [] };
  const [versions, weekly, final] = await Promise.all([
    Work.find({ student: email, project: assignment.p_id }).sort({ createdAt: -1, _id: -1 }).lean(),
    Weekly.find({ s_id: email }).lean(),
    Final.findOne({ s_id: email }).lean(),
  ]);
  const work = [...versions, ...weekly.map((row) => legacy(row, 'week-' + row.week))];
  if (final) work.push(legacy(final, 'final'));
  return {
    work,
    tasks: timetable(
      assignment.start_date,
      work.some((x) => x.task === 'final')
    ),
  };
}
async function getCourse(email) {
  const course = await Course.findOne({ s_id: email });
  check(course, 'No enrolment record found. Contact student support.', 404);
  return course;
}
async function assignmentFor(email) {
  return Assignment.findOne({ sp_id: email }).lean();
}
module.exports = { courseView, getCourse, assignmentFor, getProject, records, timetable };
