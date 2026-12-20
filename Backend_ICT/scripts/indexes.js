require('dotenv').config({ quiet: true });
process.env.NODE_ENV = 'production';
const mongoose = require('mongoose');
const connect = require('../db/dbConnect');
const { Work } = require('../model/records');
const models = [
  require('../model/Signup'),
  require('../model/studentCourseData'),
  require('../model/studentsWithProjectData'),
  require('../model/discussion'),
  Work,
];

async function create() {
  await connect();
  for (const model of models) {
    await model.createIndexes();
    console.log('Indexes ready for', model.modelName);
  }
}

create()
  .catch(() => {
    console.error(
      'Index creation failed. Check the database connection, permissions and duplicate records.'
    );
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
