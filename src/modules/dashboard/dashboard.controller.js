const dashboardService = require('./dashboard.service');

async function get(req, res) {
  res.json(await dashboardService.getDashboard());
}

module.exports = { get };
