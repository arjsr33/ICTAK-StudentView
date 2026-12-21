const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const seed = require('../scripts/seed');
const password = crypto.randomUUID();

let server, base, recovery;
const mongo = process.env.TEST_MONGO || 'mongodb://127.0.0.1:27017';
assert.match(mongo, /^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/);
process.env.MONGODB_URL = mongo + '/ictak_test_' + crypto.randomBytes(6).toString('hex');
process.env.JWT_SECRET = crypto.randomUUID();
process.env.NODE_ENV = 'test';
process.env.SMTP_URL = '';
process.env.GMAIL_APP_PASSWORD = '';
process.env.CROSS_SITE = 'false';
process.env.UPLOAD_MB = '10';

before(async () => {
  const app = require('../app');
  app.locals.sendRecovery = async (_, url) => {
    recovery = url.split('#')[1];
  };
  await mongoose.connect(process.env.MONGODB_URL);
  await seed(password);
  server = await new Promise((resolve) => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  base = 'http://127.0.0.1:' + server.address().port + '/api';
});
after(async () => {
  server?.close();
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

function client() {
  let cookie = '';
  return async (path, method = 'GET', body, status = 200) => {
    const headers = { cookie, 'X-ICTAK-Request': 'portal' };
    if (body && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    const res = await fetch(base + path, { method, headers, body });
    if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
    const data = res.headers.get('content-type')?.includes('json') ? await res.json() : await res.text();
    assert.equal(res.status, status, path + ' ' + JSON.stringify(data).slice(0, 140));
    return data;
  };
}
async function login(alias) {
  const api = client();
  await api('/auth/login', 'POST', { email: alias + '@example.test', password });
  return api;
}
const pdf = '%PDF-1.4\nExample\n%%EOF';
function file(content = pdf) {
  const data = new FormData();
  data.set('files', new Blob([content]), 'report.pdf');
  return data;
}

test('readiness confirms the database accepts commands', async () => {
  assert.deepEqual(await client()('/health'), { ready: true });
});

test('pending applications require verified marks, and assignment is unique', async () => {
  const student = client();
  const email = 'pending@example.test';
  await student('/students/me', 'GET', null, 401);
  await student(
    '/auth/register',
    'POST',
    {
      name: 'Test',
      email,
      password,
      phone: '1000000002',
      batch: 'Full Stack Development',
      accepted: true,
      role: 'staff',
    },
    201
  );
  const { student: person } = await student('/students/me');
  assert.equal(person.score, null);
  await student('/staff', 'GET', null, 403);
  await student('/students/select-project', 'POST', { project: '101' }, 403);
  const staff = await login('staff');
  const enrol = (score) =>
    staff('/staff/students/' + person.id, 'PUT', {
      score,
      mentor: 'Staff',
      start: '2026-01-01',
      course: person.course,
    });
  await enrol(50);
  await student('/students/select-project', 'POST', { project: '101' }, 403);
  await enrol(75);
  await student('/students/select-project', 'POST', { project: '107' }, 404);
  await student('/students/select-project', 'POST', { project: '101' }, 201);
  await student('/students/select-project', 'POST', { project: '102' }, 409);
  await student('/submissions/week-1', 'POST', file(), 403);
});

test('private file round trip, re-submission, grades, final, viva and certificates', async () => {
  const student = await login('student'),
    other = await login('learner'),
    staff = await login('staff');
  await student('/submissions/viva', 'POST', file(), 403);
  await student('/submissions/week-1', 'POST', file('bad type'), 400);
  await student('/submissions/week-1', 'POST', file('%PDF-' + 'x'.repeat(10485760)), 400);
  const { receipt } = await student('/submissions/week-1', 'POST', file(), 201);
  const path = '/submissions/' + receipt + '/file';
  assert.equal(await student(path), pdf);
  assert.equal(await staff(path), pdf);
  await other(path, 'GET', null, 404);
  await staff('/staff/work/' + receipt, 'PUT', { marks: 84, feedback: 'Nicely tested' });
  await student('/submissions/week-1', 'POST', file(), 201);
  const { work, student: person } = await student('/students/me');
  assert.equal(work[1].marks, 84);
  assert.equal(work[0].marks, undefined);
  assert.equal(work[0].attachment, undefined);
  await student('/submissions/final', 'POST', file(), 201);
  await student('/submissions/viva', 'POST', file(), 201);
  await staff('/staff/students/' + person.id + '/certificate', 'POST', file(), 204);
  assert.equal(await student('/students/certificate'), pdf);
  await other('/students/certificate', 'GET', null, 404);
});

test('forum respects authorship and stores replies', async () => {
  const a = await login('student'),
    b = await login('learner');
  await a('/discussions', 'POST', { text: 'When is the review?' }, 201);
  const [question] = await b('/discussions');
  const path = '/discussions/' + question.id;
  await b(path, 'DELETE', null, 403);
  await b(path + '/replies', 'POST', { text: 'Next week' }, 201);
  await a(path, 'PATCH', { resolved: true }, 204);
  const [updated] = await a('/discussions');
  assert.equal(updated.resolved, true);
  assert.equal(updated.replies[0].text, 'Next week');
  await a(path, 'DELETE', null, 204);
});

test('historical assignments and feedback survive without exposing random scores or fake downloads', async () => {
  const email = 'archive@example.test';
  const batch = 'Full Stack Development';
  const account = await require('../model/Signup')
    .findOne({ email: 'student@example.test' })
    .select('+password');
  await require('../model/Signup').create({
    email,
    batch,
    name: 'Archive Student',
    password: account.password,
  });
  await require('../model/studentCourseData').create({
    s_id: email,
    s_name: 'Archive Student',
    s_exitscore: 90,
    s_grade: 'A',
    s_mentor: 'Demo',
    s_course: batch,
  });
  await require('../model/studentsWithProjectData').create({ sp_id: email, p_id: '101' });
  await require('../model/weeklySubmissionData').create({
    s_id: email,
    week: '1',
    files: 'missing.pdf',
    mentormarks: '79',
    mentorcomments: 'Historical review',
  });
  const student = await login('archive');
  const data = await student('/students/me');
  assert.equal(data.student.score, null);
  assert.equal(data.student.mentor, null);
  assert.equal(data.assignment.p_id, '101');
  assert.equal(data.work[0].legacy, true);
  assert.equal(data.work[0].marks, 79);
  assert.equal(data.work[0].feedback, 'Historical review');
  await student('/submissions/' + data.work[0]._id + '/file', 'GET', null, 404);
});

test('new sessions, origin checks and logout enforce the browser contract', async () => {
  const unknown = client();
  assert.equal(await unknown('/auth/session'), null);
  const user = await login('student');
  const session = await user('/auth/session');
  assert.equal(session.email, 'student@example.test');
  assert.equal(session.password, undefined);
  const crossOrigin = await fetch(base + '/contact', {
    method: 'POST',
    headers: { Origin: 'https://example.invalid', 'X-ICTAK-Request': 'portal' },
  });
  assert.equal(crossOrigin.status, 403);
  await user('/auth/logout', 'POST', null, 204);
  await user('/students/me', 'GET', null, 401);
});

test('reset links expire, are single use and revoke previous sessions', async () => {
  const a = client(),
    guest = client();
  const email = 'reset@example.test';
  await a(
    '/auth/register',
    'POST',
    {
      email,
      password,
      name: 'Recovery test',
      batch: 'Cloud Computing',
      phone: '1000000006',
      accepted: true,
    },
    201
  );
  await guest('/auth/forgot-password', 'POST', { email });
  await require('../model/Signup').updateOne({ email }, { resetExpires: new Date(0) });
  await guest('/auth/reset-password', 'POST', { token: recovery, password }, 400);
  await guest('/auth/forgot-password', 'POST', { email });
  const next = { token: recovery, password: crypto.randomUUID() };
  await guest('/auth/reset-password', 'POST', next, 204);
  await guest('/auth/reset-password', 'POST', next, 400);
  await a('/auth/me', 'GET', null, 401);
  await guest('/auth/login', 'POST', { email, password: next.password });
});

test('teacher sees only assigned activity and loses access when unassigned', async () => {
  const teacher = await login('teacher');
  const admin = await login('staff');
  const student = await login('student');
  const other = await login('learner');
  await student('/discussions', 'POST', { text: 'How do I submit an update?' }, 201);
  const [q] = await other('/discussions');
  await other('/discussions/' + q.id + '/replies', 'POST', { text: 'Other learner answer' }, 201);
  await student('/discussions/' + q.id + '/replies', 'POST', { text: 'Thanks for the help.' }, 201);
  const { receipt } = await student('/submissions/week-2', 'POST', file(), 201);
  const list = await teacher('/staff');
  assert.deepEqual(
    list.students.map((s) => s.email),
    ['student@example.test']
  );
  assert.deepEqual(list.enquiries, []);
  assert.deepEqual(list.teachers, []);
  assert.ok(!JSON.stringify(list).includes('Other learner answer'));
  const [row] = list.students;
  const details = await teacher('/staff/students/' + row.id);
  assert.ok(details.student.activity.some((a) => a.detail === 'Thanks for the help.'));
  assert.ok(row.activity.some((a) => a.type === 'question'));
  assert.ok(row.activity.some((a) => a.type === 'project'));
  assert.ok(row.activity.some((a) => a.work === receipt && a.pending));
  const all = await admin('/staff');
  const peer = all.students.find((s) => s.email === 'learner@example.test');
  const id = all.teachers[0]._id;
  await teacher('/staff/students/' + peer.id, 'GET', null, 404);
  await teacher('/staff/students/' + row.id, 'PUT', {}, 403);
  await teacher('/staff/students/' + row.id + '/certificate', 'POST', file(), 403);
  await teacher('/staff/students/' + peer.id + '/teacher', 'PUT', { teacherId: id }, 403);
  await teacher('/staff/enquiries/' + row.id, 'PATCH', {}, 403);
  await teacher('/submissions/week-1', 'POST', file(), 403);
  const review = { marks: 0, feedback: 'Please revise.' };
  const path = '/submissions/' + receipt + '/file';
  assert.equal(await teacher(path), pdf);
  await teacher('/staff/work/' + receipt, 'PUT', review);
  const refreshed = await teacher('/staff');
  assert.equal(refreshed.students[0].activity.find((a) => a.work === receipt).pending, false);
  const assign = '/staff/students/' + row.id + '/teacher';
  await admin(assign, 'PUT', { teacherId: peer.account }, 400);
  await admin(assign, 'PUT', { teacherId: null }, 204);
  assert.deepEqual((await teacher('/staff')).students, []);
  await teacher(path, 'GET', null, 404);
  await teacher('/staff/work/' + receipt, 'PUT', review, 403);
  await teacher('/staff/students/' + row.id, 'GET', null, 404);
  await admin(assign, 'PUT', { teacherId: id }, 204);
  assert.equal((await teacher('/staff')).students.length, 1);
});

test('only admins can grant and revoke dedicated teacher accounts, invalidating old sessions', async () => {
  const admin = await login('staff');
  const teacher = await login('teacher');
  const applicant = client();
  const email = 'newteacher@example.test';
  await applicant(
    '/auth/teacher-request',
    'POST',
    {
      email,
      password,
      name: 'New teacher',
      batch: 'Cloud Computing',
      phone: '1000000005',
      accepted: true,
      role: 'teacher',
    },
    201
  );
  const { students, teachers, requests } = await admin('/staff');
  assert.equal(
    students.some((s) => s.email === email),
    false
  );
  assert.deepEqual((await teacher('/staff')).requests, []);
  const row = requests.find((s) => s.email === email);
  const path = '/staff/teachers/' + row._id;
  const change = { enabled: true, confirmed: true, email };
  await applicant('/auth/login', 'POST', { email, password }, 403);
  await applicant(path, 'PUT', change, 401);
  const learner = await login('learner');
  await learner(path, 'PUT', change, 403);
  await admin(
    '/staff/teachers/' + students[0].account,
    'PUT',
    { ...change, email: students[0].email },
    409
  );
  await teacher(path, 'PUT', change, 403);
  const assigned = teachers.find((t) => t.email === 'teacher@example.test');
  await admin(
    '/staff/teachers/' + assigned._id,
    'PUT',
    { ...change, enabled: false, email: assigned.email },
    409
  );
  await admin(path, 'PUT', { ...change, confirmed: false }, 400);
  await admin(path, 'PUT', change, 204);
  await applicant('/students/me', 'GET', null, 401);
  const signedIn = await login('newteacher');
  assert.deepEqual((await signedIn('/staff')).students, []);
  await admin(path, 'PUT', { ...change, enabled: false }, 204);
  await signedIn('/staff', 'GET', null, 401);
  await applicant('/auth/login', 'POST', { email, password }, 403);
});

test('identity review blocks account access and disclosure while preserving admin history', async () => {
  const Signup = require('../model/Signup');
  const Course = require('../model/studentCourseData');
  const email = 'review-hold@example.test';
  const student = client();
  const admin = await login('staff');
  const teacher = await login('teacher');
  await student('/auth/register', 'POST', {
    name: 'Hold', email, password, phone: '1000000006', batch: 'Example', accepted: true,
  }, 201);
  await student('/auth/forgot-password', 'POST', { email });
  const previous = recovery;
  await Signup.updateOne({ email }, { identityReview: true });
  const course = await Course.findOneAndUpdate(
    { s_id: email },
    { identityReview: true, legacyHistory: true, teacherId: (await Signup.findOne({ role: 'teacher' }))._id }
  );
  await mongoose.connection.collection('legacyregistrations').insertOne({
    lookupEmail: email, name: 'Original', privateField: 'excluded',
  });
  await mongoose.connection.collection('legacyenrolments').insertOne({
    lookupEmail: email, s_exitscore: 0,
  });
  await student('/auth/me', 'GET', null, 401);
  await student('/auth/login', 'POST', { email, password }, 401);
  await student('/auth/forgot-password', 'POST', { email });
  assert.equal(recovery === previous, true);
  await student('/auth/reset-password', 'POST', { token: previous, password }, 400);
  const path = '/staff/students/' + course._id;
  const view = await admin(path);
  assert.equal(view.history.accounts[0].name, 'Original');
  assert.equal(view.history.accounts[0].privateField, undefined);
  assert.equal(view.history.courses[0].s_exitscore, 0);
  assert.equal(view.student.identityReview, true);
  await teacher(path, 'GET', null, 404);
  await admin(path, 'PUT', {}, 409);
  await admin(path + '/teacher', 'PUT', { teacherId: null }, 409);
});

test('legacy reconciliation keeps original identities and marks without choosing a score', () => {
  const { planLegacy } = require('../scripts/legacy');
  const first = { name: 'A', email: 'first@example.test', password, _id: 1 };
  const second = { ...first, name: 'B', email: 'FIRST@example.test', _id: 2 };
  const course = { s_id: first.email, s_name: 'A', s_exitscore: 0, _id: 3 };
  const other = { ...course, s_exitscore: 95, _id: 4 };
  const result = planLegacy([first, second], [course, other]);
  assert.equal(result.signups.length, 1);
  assert.equal(result.studentcourses.length, 1);
  assert.equal(result.signups[0].identityReview, true);
  assert.equal(result.studentcourses[0].identityReview, true);
  assert.equal(result.studentcourses[0].s_exitscore, undefined);
  assert.deepEqual(result.legacyenrolments.map(row => row.s_exitscore), [0, 95]);
  assert.deepEqual(result.legacyregistrations.map(row => row.name), ['A', 'B']);
  assert.ok(result.legacyregistrations.every(row => !('password' in row)));
  const same = planLegacy([first, { ...second, name: 'A' }], [course, other]);
  assert.equal(same.signups[0].identityReview, false);
  assert.equal(same.signups[0].password, 'reset-required');
  assert.throws(() => planLegacy([{ ...first, role: 'staff' }], []));
});
