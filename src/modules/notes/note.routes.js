const { Router } = require('express');
const { z } = require('zod');
const validate = require('../../middleware/validate');
const { requireRole } = require('../../middleware/authorize');
const { ROLES } = require('../../utils/constants');
const { noteSchema } = require('./note.schema');
const controller = require('./note.controller');

const router = Router();
router.use(requireRole(ROLES.ADMIN));

router.get('/', controller.list);
router.post('/', validate(noteSchema), controller.create);
router.put('/:noteId', validate(noteSchema), controller.update);
router.patch('/:noteId/status', validate(z.object({ status: z.enum(['pending', 'done']) })), controller.setStatus);
router.delete('/:noteId', controller.remove);

module.exports = router;
