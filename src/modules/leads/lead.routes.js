/** Mounted at /api/leads. Admin only, except GET /me for a logged-in lead. */
const { Router } = require('express');
const validate = require('../../middleware/validate');
const { requireRole } = require('../../middleware/authorize');
const { ROLES } = require('../../utils/constants');
const { createTrainerSchema } = require('../trainers/trainer.schema');
const { leadSchema } = require('./lead.schema');
const controller = require('./lead.controller');

const router = Router();

router.get('/me', requireRole(ROLES.LEAD), controller.me);

router.use(requireRole(ROLES.ADMIN));

router.get('/', controller.list);
router.post('/', validate(leadSchema), controller.create);
router.get('/:leadId', controller.getOne);
router.put('/:leadId', validate(leadSchema), controller.update);
router.delete('/:leadId', controller.remove);
router.post('/:leadId/convert', validate(createTrainerSchema), controller.convert);

module.exports = router;
