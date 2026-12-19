/** Every API route in one place. */
const { Router } = require('express');
const authenticate = require('./middleware/authenticate');
const authRoutes = require('./modules/auth/auth.routes');
const trainerRoutes = require('./modules/trainers/trainer.routes');
const paymentRoutes = require('./modules/payments/payment.routes');
const projectRoutes = require('./modules/projects/project.routes');
const leadRoutes = require('./modules/leads/lead.routes');
const dashboardRoutes = require('./modules/dashboard/dashboard.routes');
const rateRoutes = require('./modules/rates/rate.routes');

const router = Router();

router.get('/health', (req, res) => res.json({ status: 'ok' }));

router.use('/auth', authRoutes);

// Everything below needs a logged-in user
router.use(authenticate);
router.use('/dashboard', dashboardRoutes);
router.use('/exchange-rate', rateRoutes);
router.use('/leads', leadRoutes);
router.use('/trainers/:trainerId/payments', paymentRoutes);
router.use('/trainers/:trainerId/projects', projectRoutes);
router.use('/trainers', trainerRoutes);

module.exports = router;
