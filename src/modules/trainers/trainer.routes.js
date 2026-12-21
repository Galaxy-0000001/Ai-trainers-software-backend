const { Router } = require('express');
const validate = require('../../middleware/validate');
const { requireRole, requireTrainerAccess } = require('../../middleware/authorize');
const { ROLES } = require('../../utils/constants');
const {
  createTrainerSchema,
  updateTrainerSchema,
  trainerSelfUpdateSchema,
  updateTrainerCheckInSchema,
} = require('./trainer.schema');
const controller = require('./trainer.controller');

const router = Router();
const adminOnly = requireRole(ROLES.ADMIN);
const validateTrainerUpdate = (req, res, next) => {
  const schema = req.user.role === ROLES.ADMIN ? updateTrainerSchema : trainerSelfUpdateSchema;
  return validate(schema)(req, res, next);
};

router.get('/', adminOnly, controller.list);
router.get('/next-code', adminOnly, controller.nextCode); // before '/:trainerId'
router.post('/', adminOnly, validate(createTrainerSchema), controller.create);

router.get('/:trainerId', requireTrainerAccess, controller.getOne);
router.patch('/:trainerId/check-in', adminOnly, validate(updateTrainerCheckInSchema), controller.updateCheckIn);
router.put('/:trainerId', requireTrainerAccess, validateTrainerUpdate, controller.update);
router.delete('/:trainerId', adminOnly, controller.remove);

module.exports = router;
