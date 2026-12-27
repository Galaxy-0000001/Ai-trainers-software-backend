const { Router } = require('express');
const validate = require('../../middleware/validate');
const { requireRole } = require('../../middleware/authorize');
const { ROLES } = require('../../utils/constants');
const { whatsappTemplateSchema } = require('./whatsappTemplate.schema');
const controller = require('./whatsappTemplate.controller');

const router = Router();
router.use(requireRole(ROLES.ADMIN));

router.get('/', controller.list);
router.post('/', validate(whatsappTemplateSchema), controller.create);
router.put('/:templateId', validate(whatsappTemplateSchema), controller.update);
router.delete('/:templateId', controller.remove);

module.exports = router;
