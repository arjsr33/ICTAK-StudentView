const { isObjectIdOrHexString } = require('mongoose');

function check(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { publicStatus: status });
}
function field(value, name, max = 120, optional = false) {
  if (optional && value == null) return '';
  check(typeof value === 'string', 'Enter a valid ' + name + '.');
  const clean = value.trim();
  check((optional || clean) && clean.length <= max, 'Check ' + name + ' (up to ' + max + ' characters).');
  return clean;
}
function email(value) {
  const address = field(value, 'email', 254).toLowerCase();
  check(/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z0-9-]+$/.test(address), 'Enter a valid email address.');
  return address;
}
function phone(value) {
  const digits = field(value, 'phone', 20).replace(/[\s-]/g, '');
  check(/^(\+91)?[0-9]{10}$/.test(digits), 'Enter a 10-digit phone number.');
  return digits;
}
function score(value) {
  check(Number.isInteger(value) && value >= 0 && value <= 100, 'Enter an integer from 0 to 100.');
  return value;
}
function id(value) {
  check(isObjectIdOrHexString(value), 'Invalid record identifier.');
  return value;
}
module.exports = { check, field, email, phone, score, id };
