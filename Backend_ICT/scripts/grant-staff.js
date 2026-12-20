require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connect = require('../db/dbConnect');
const Signup = require('../model/Signup');
const { email } = require('../lib/validation');

async function grant() {
  const address = email(process.argv[2]);
  await connect();
  const user = await Signup.findOneAndUpdate(
    { email: address },
    { $set: { role: 'staff' }, $inc: { sessionVersion: 1 } }
  );
  if (!user) throw new Error('Register the staff account first.');
  console.log('Staff access granted. Sign in again.');
}
grant()
  .catch(() => {
    console.error('Grant failed. Check the database and registered email.');
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
