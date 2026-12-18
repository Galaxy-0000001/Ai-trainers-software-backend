/** Mounted at /api/trainers/:trainerId/payments. Trainers can view; only admins can change. */
const { Router } = require('express');
const validate = require('../../middleware/validate');
const { requireRole, requireTrainerAccess } = require('../../middleware/authorize');
const { ROLES } = require('../../utils/constants');
const { paymentSchema, commissionSchema } = require('./payment.schema');
const controller = require('./payment.controller');

const router = Router({ mergeParams: true });
const adminOnly = requireRole(ROLES.ADMIN);

router.use(requireTrainerAccess);

router.get('/', controller.list);
router.post('/', adminOnly, validate(paymentSchema), controller.create);
router.put('/:paymentId', adminOnly, validate(paymentSchema), controller.update);
router.patch('/:paymentId/commission', adminOnly, validate(commissionSchema), controller.updateCommission);
router.delete('/:paymentId', adminOnly, controller.remove);

module.exports = router;
