/** Mounted at /api/exchange-rate. Any logged-in user: forms use it to preview conversions. */
const { Router } = require('express');
const { getUsdInrRate } = require('./rate.service');

const router = Router();

router.get('/', async (req, res) => {
  res.json(await getUsdInrRate());
});

module.exports = router;
