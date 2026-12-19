/**
 * Mounted at /api/trainers/:trainerId/projects.
 * Trainers can add a project and add entries (numbers only go up).
 * Editing or deleting a project, or lowering a number, is admin only.
 */
const { Router } = require('express');
const validate = require('../../middleware/validate');
const { requireRole, requireTrainerAccess } = require('../../middleware/authorize');
const { ROLES } = require('../../utils/constants');
const { projectSchema, progressSchema } = require('./project.schema');
const controller = require('./project.controller');

const router = Router({ mergeParams: true });
const adminOnly = requireRole(ROLES.ADMIN);

router.use(requireTrainerAccess);

router.get('/', controller.list);
router.post('/', validate(projectSchema), controller.create);
router.put('/:projectId', adminOnly, validate(projectSchema), controller.update);
router.patch('/:projectId/progress', validate(progressSchema), controller.updateProgress);
router.delete('/:projectId', adminOnly, controller.remove);
router.put('/:projectId/entries/:entryId', adminOnly, validate(progressSchema), controller.updateEntry);
router.delete('/:projectId/entries/:entryId', adminOnly, controller.removeEntry);

module.exports = router;
