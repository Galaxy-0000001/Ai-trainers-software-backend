const { Router } = require('express');
const validate = require('../../middleware/validate');
const { requireRole, requireTrainerAccess } = require('../../middleware/authorize');
const { ROLES } = require('../../utils/constants');
const { createTrainerSchema, updateTrainerSchema } = require('./trainer.schema');
const controller = require('./trainer.controller');

const router = Router();
const adminOnly = requireRole(ROLES.ADMIN);

router.get('/', adminOnly, controller.list);
router.post('/', adminOnly, validate(createTrainerSchema), controller.create);

router.get('/:trainerId', requireTrainerAccess, controller.getOne);
router.put('/:trainerId', adminOnly, validate(updateTrainerSchema), controller.update);
router.delete('/:trainerId', adminOnly, controller.remove);

module.exports = router;
