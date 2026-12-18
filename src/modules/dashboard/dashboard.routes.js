/** Mounted at /api/dashboard. Admin only. */
const { Router } = require('express');
const { requireRole } = require('../../middleware/authorize');
const { ROLES } = require('../../utils/constants');
const controller = require('./dashboard.controller');

const router = Router();

router.get('/', requireRole(ROLES.ADMIN), controller.get);

module.exports = router;
