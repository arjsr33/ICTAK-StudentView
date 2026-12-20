const Course = require('../model/studentCourseData');
const Assignment = require('../model/studentsWithProjectData');
const Project = require('../model/projectData');
const Available = require('../model/availableProjectData');
const Signup = require('../model/Signup');
const bcrypt = require('bcrypt');

const examples = [
  [
    '101',
    'Library Management System',
    'Full Stack Development',
    'LibraryManagement.webp',
    'Build a searchable book catalogue and manage loans, renewals and overdue returns.',
    'https://react.dev/learn',
  ],
  [
    '102',
    'Travel Planner',
    'Full Stack Development',
    'TravelManagement.webp',
    'Organise a trip with saved places, itineraries and shared budgets.',
    'https://developer.mozilla.org/en-US/docs/Web',
  ],
  [
    '103',
    'Inventory Analytics',
    'Data Science & Analytics',
    'InventoryManagement.webp',
    'Forecast stock levels and visualise changes in sales over time.',
    'https://pandas.pydata.org/docs/',
  ],
  [
    '104',
    'Online Classroom',
    'Cloud Computing',
    'Onlinelearning.webp',
    'Deploy a cloud classroom with reliable access to class notes and videos.',
    'https://docs.aws.amazon.com/',
  ],
  [
    '105',
    'Access Management',
    'Cybersecurity',
    'Fingerprint.webp',
    'Design role-based access and audit trails for a campus application.',
    'https://owasp.org/',
  ],
  [
    '106',
    'Book Recommendations',
    'Artificial Intelligence',
    'LibraryManagement.webp',
    'Suggest related books using a public catalogue and reader preferences.',
    'https://scikit-learn.org/stable/',
  ],
  [
    '107',
    'Restaurant Orders',
    'Mobile App Development',
    'RestaurantManagement.webp',
    'Design an accessible ordering experience for mobile users.',
    'https://reactnative.dev/docs/getting-started',
  ],
];

async function seed(password, withSampleHistory = false) {
  for (const [id, name, course, backgroundImage, details, resource] of examples) {
    const summary = { id, name, course, details, company: 'Chandni Academy practice project' };
    await Available.updateOne({ id }, { $setOnInsert: summary }, { upsert: true });
    await Project.updateOne(
      { id },
      {
        $setOnInsert: {
          ...summary,
          backgroundImage,
          overview: ['Define the user journey, implement the core features and document how to test them.'],
          prerequisiteKnowledge: ['Version control', 'Course fundamentals'],
          referenceMaterials: [{ week: 1, material: resource }],
          weeklySubmissionFormat: 'Share your progress, a repository link or a file and any questions.',
          finalReportFormat: 'Include the project report, setup steps and a demonstration link.',
          vivaVoceFormat: 'Share a presentation covering your approach, results and lessons learned.',
        },
      },
      { upsert: true }
    );
  }
  const hash = await bcrypt.hash(password, 12);
  const teacher = await Signup.create({
    name: 'Meera Das',
    email: 'teacher@example.test',
    password: hash,
    phone: '1000000003',
    role: 'teacher',
  });
  for (const [alias, name] of [
    ['student', 'Anu Menon'],
    ['staff', 'Academy Admin'],
    ['learner', 'Asha Nair'],
  ]) {
    const email = alias + '@example.test';
    const batch = examples[0][2];
    const start = new Date(Date.now() - (withSampleHistory ? 26 : 36) * 86400000);
    await Signup.create({
      createdAt: new Date(start.getTime() - 86400000),
      name,
      email,
      phone: '1000000001',
      batch,
      password: hash,
      role: alias === 'staff' ? 'staff' : 'student',
    });
    if (alias === 'staff') continue;
    await Course.create({
      s_id: email,
      s_name: name,
      s_course: batch,
      s_startdate: start.toISOString().slice(0, 10),
      s_mentor: alias === 'student' ? teacher.name : 'Course Reviewer',
      teacherId: alias === 'student' ? teacher._id : undefined,
      s_grade: 'B',
      s_exitscore: 85,
      verifiedAt: start,
      verifiedBy: 'staff@example.test',
    });
    if (alias === 'student') {
      await Assignment.create({
        sp_id: email,
        sp_name: name,
        p_id: '101',
        p_name: examples[0][1],
        start_date: start,
      });
      if (withSampleHistory) {
        const { Work } = require('../model/records');
        const daysAgo = (n) => new Date(Date.now() - n * 86400000);
        await Work.create({
          student: email,
          project: '101',
          task: 'week-1',
          createdAt: daysAgo(13),
          links: 'https://example.com/plan',
          comments: 'Initial plan and data model.',
          reviewedAt: daysAgo(11),
          reviewedBy: 'staff@example.test',
          marks: 85,
          feedback: 'Clear project plan. Include a test for simultaneous requests.',
        });
        await Work.create({
          student: email,
          project: '101',
          task: 'week-2',
          createdAt: daysAgo(6),
          links: 'https://example.com/catalogue',
          comments: 'Catalogue search and filtering.',
        });
      }
    }
  }
}

if (require.main === module) {
  const mongoose = require('mongoose');
  const uri = process.env.MONGODB_URL;
  const secret = process.env.DEMO_PASSWORD;
  if (
    !/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/(?:chandni_demo|ictak_demo)$/.test(uri) ||
    process.env.NODE_ENV === 'production' ||
    !secret ||
    secret.length < 10
  ) {
    throw new Error('Use a loopback chandni_demo database and set DEMO_PASSWORD (10+ characters).');
  }
  mongoose
    .connect(uri)
    .then(async () => {
      if (await Signup.exists({})) throw new Error('Demo database already has accounts.');
      await seed(secret, true);
      console.log('Fictional demo records created.');
    })
    .catch((error) => {
      console.error(error.name, 'Check the local demo setup.');
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}
module.exports = seed;
