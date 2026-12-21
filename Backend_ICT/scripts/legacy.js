// Pure planner for the original, unverified student database. No database I/O.
const assert = require('node:assert/strict');
const { email } = require('../lib/validation');

const normalize = (value) => String(value ?? '').trim().toLowerCase();
const different = (values) => new Set(values.map(normalize)).size > 1;
const hasPassword = (user) => /^\$2[ab]\$\d{2}\$.{53}$/.test(user.password);

function groupByAddress(rows, key) {
  const groups = new Map();
  for (const row of rows) {
    const address = email(row[key]);
    if (!groups.has(address)) groups.set(address, []);
    groups.get(address).push(row);
  }
  return groups;
}

// Keep source IDs and all non-credential fields. The encrypted backup retains
// original credential data, which must never be served by the portal.
function archive(row, address) {
  const copy = { ...row, lookupEmail: address };
  for (const field of ['password', 'resetDigest', 'resetExpires']) delete copy[field];
  return copy;
}

function planLegacy(registrations, enrolments) {
  assert(registrations.every((row) => !row.role && !row.sessionVersion && !row.resetDigest));
  assert(enrolments.every((row) => !row.verifiedAt && !row.teacherId && !row.certificate));
  const users = groupByAddress(registrations, 'email');
  const courses = groupByAddress(enrolments, 's_id');
  const plan = { signups: [], studentcourses: [], legacyregistrations: [], legacyenrolments: [] };
  for (const address of new Set([...users.keys(), ...courses.keys()])) {
    // Input is sorted by ObjectId so this only selects a stable record ID.
    const accounts = users.get(address) || [];
    const rows = courses.get(address) || [];
    const repeated = accounts.length > 1 || rows.length > 1;
    const identityReview = repeated && (
      different([...accounts.map((a) => a.name), ...rows.map((r) => r.s_name)]) ||
      different(accounts.map((a) => a.phone)) ||
      different(accounts.map((a) => a.batch)) ||
      different(rows.map((r) => r.s_course))
    );
    plan.legacyregistrations.push(...accounts.map((a) => archive(a, address)));
    plan.legacyenrolments.push(...rows.map((r) => archive(r, address)));
    if (accounts.length) {
      const first = accounts[0];
      // Never promote an arbitrary password from another registration.
      const user = {
        ...first, email: address, role: 'student', sessionVersion: 1, identityReview,
        password: !repeated && hasPassword(first) ? first.password : 'reset-required',
      };
      if (identityReview) {
        user.name = 'Identity review required';
        delete user.batch;
        delete user.phone;
      }
      plan.signups.push(user);
    }
    if (rows.length) {
      const course = { ...rows[0], s_id: address, identityReview, legacyHistory: repeated };
      if (repeated) {
        // No historic score, grade, mentor or start date becomes authoritative.
        for (const key of ['s_grade', 's_exitscore', 's_startdate', 's_mentor']) delete course[key];
      }
      if (identityReview) {
        course.s_name = 'Identity review required';
        course.s_course = 'Pending review';
      }
      plan.studentcourses.push(course);
    }
  }
  return plan;
}
module.exports = { planLegacy };
