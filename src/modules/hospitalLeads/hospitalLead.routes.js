const { Router } = require('express');
const validate = require('../../middleware/validate');
const { requireRole } = require('../../middleware/authorize');
const { ROLES } = require('../../utils/constants');
const { hospitalLeadSchema } = require('./hospitalLead.schema');
const controller = require('./hospitalLead.controller');

const router = Router();
router.use(requireRole(ROLES.ADMIN));

router.get('/', controller.list);
router.post('/', validate(hospitalLeadSchema), controller.create);
router.put('/:hospitalLeadId', validate(hospitalLeadSchema), controller.update);
router.delete('/:hospitalLeadId', controller.remove);

module.exports = router;
