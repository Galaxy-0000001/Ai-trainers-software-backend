const { Router } = require('express');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');
const { loginSchema } = require('./auth.schema');
const { leadRegistrationSchema } = require('../leads/lead.schema');
const controller = require('./auth.controller');

const router = Router();

router.post('/admin/login', validate(loginSchema), controller.adminLogin);
router.post('/trainer/login', validate(loginSchema), controller.trainerLogin);
router.post('/lead/login', validate(loginSchema), controller.leadLogin);
router.post('/lead/register', validate(leadRegistrationSchema), controller.leadRegister);
router.get('/me', authenticate, controller.me);

module.exports = router;
