/**
 * Mounted at /api/trainers/:trainerId/projects.
 * Trainers can add a project and add week entries.
 * Editing or deleting a project, or editing/deleting a week, is admin only.
 */
const { Router } = require('express');
const validate = require('../../middleware/validate');
const { requireRole, requireTrainerAccess } = require('../../middleware/authorize');
const { ROLES } = require('../../utils/constants');
const { projectSchema, projectDetailsSchema, weekSchema } = require('./project.schema');
const controller = require('./project.controller');

const router = Router({ mergeParams: true });
const adminOnly = requireRole(ROLES.ADMIN);

router.use(requireTrainerAccess);

router.get('/', controller.list);
router.post('/', validate(projectSchema), controller.create);
router.put('/:projectId', adminOnly, validate(projectDetailsSchema), controller.update);
router.delete('/:projectId', adminOnly, controller.remove);

router.post('/:projectId/entries', validate(weekSchema), controller.addWeek);
router.put('/:projectId/entries/:entryId', adminOnly, validate(weekSchema), controller.updateWeek);
router.delete('/:projectId/entries/:entryId', adminOnly, controller.removeWeek);

module.exports = router;
