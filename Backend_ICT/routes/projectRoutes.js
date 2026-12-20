const router = require('express').Router();
const Reference = require('../model/referenceData');
const { check } = require('../lib/validation');
const { assignmentFor, getProject } = require('../lib/academics');

router.get('/current', async (req, res) => {
  const assignment = await assignmentFor(req.user.email);
  check(assignment, 'Choose a project to view materials.', 404);
  const [project, refs] = await Promise.all([
    getProject(assignment.p_id),
    Reference.findOne({ p_id: assignment.p_id }).lean(),
  ]);
  res.json({ project, links: [refs?.ref1, refs?.ref2, refs?.ref3, refs?.ref4].filter(Boolean) });
});
module.exports = router;
