const authService = require('./auth.service');

async function adminLogin(req, res) {
  res.json(await authService.loginAdmin(req.body));
}

async function trainerLogin(req, res) {
  res.json(await authService.loginTrainer(req.body));
}

async function leadLogin(req, res) {
  res.json(await authService.loginLead(req.body));
}

async function me(req, res) {
  res.json(await authService.getCurrentUser(req.user));
}

module.exports = { adminLogin, trainerLogin, leadLogin, me };
