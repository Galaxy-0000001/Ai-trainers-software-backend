/**
 * Mounted at /api/trainers/:trainerId/projects.
 * Admins manage projects; a trainer can only update the progress numbers (upwards).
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
router.post('/', adminOnly, validate(projectSchema), controller.create);
router.put('/:projectId', adminOnly, validate(projectSchema), controller.update);
router.patch('/:projectId/progress', validate(progressSchema), controller.updateProgress);
router.delete('/:projectId', adminOnly, controller.remove);

module.exports = router;
