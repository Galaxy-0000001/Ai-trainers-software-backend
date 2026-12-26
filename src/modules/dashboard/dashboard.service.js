/** Builds everything the admin dashboard shows, in one response. */
const { INACTIVE_STATUSES, TRAINER_STATUSES, TRAINER_TYPES } = require('../../utils/constants');
const repository = require('./dashboard.repository');

const MONTHS = 12;
const TIME_ZONE = 'Asia/Kolkata';

/** The last N months as 'YYYY-MM', oldest first, in Indian time. */
function lastMonths(count) {
  const [year, month] = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit' })
    .format(new Date())
    .split('-')
    .map(Number);

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1 - (count - 1 - index), 1));
    return date.toISOString().slice(0, 7);
  });
}

/** Turns [{ value, count }] into one entry per known key, zero when missing. */
function countsFor(keys, rows) {
  return keys.map((key) => ({ key, count: Number(rows.find((row) => row.value === key)?.count ?? 0) }));
}

/** Puts monthly rows on the full month list so empty months show as zero. */
function byMonth(months, rows, fields) {
  return months.map((month) => {
    const row = rows.find((item) => item.month === month) ?? {};
    return Object.fromEntries([['month', month], ...fields.map((field) => [field, Number(row[field] ?? 0)])]);
  });
}

async function getDashboard() {
  const months = lastMonths(MONTHS);
  const fromDate = `${months[0]}-01`;

  const [statusRows, typeRows, leads, payments, monthlyMoney, newTrainers, newLeads, topEarners, commissionDue, projects, needsYouToday] =
    await Promise.all([
      repository.countTrainersBy('status'),
      repository.countTrainersBy('role'),
      repository.leadTotals(),
      repository.paymentTotals(),
      repository.monthlyPayments(fromDate),
      repository.monthlyCreated('trainers', fromDate),
      repository.monthlyCreated('leads', fromDate),
      repository.topEarners(),
      repository.commissionDue(),
      repository.projectTotals(),
      repository.needsYouToday(),
    ]);

  const trainersByStatus = countsFor(TRAINER_STATUSES, statusRows);
  const totalTrainers = trainersByStatus.reduce((sum, item) => sum + item.count, 0);
  const inactiveTrainers = trainersByStatus
    .filter((item) => INACTIVE_STATUSES.includes(item.key))
    .reduce((sum, item) => sum + item.count, 0);

  return {
    trainers: {
      total: totalTrainers,
      active: totalTrainers - inactiveTrainers,
      byStatus: trainersByStatus,
      byType: countsFor(TRAINER_TYPES, typeRows),
    },
    leads: {
      ...leads,
      open: leads.total - leads.converted,
      conversionRate: leads.total ? leads.converted / leads.total : 0,
    },
    payments,
    projects,
    monthly: {
      money: byMonth(months, monthlyMoney, ['withdrawn', 'received', 'commission']),
      growth: months.map((month) => ({
        month,
        trainers: Number(newTrainers.find((row) => row.month === month)?.count ?? 0),
        leads: Number(newLeads.find((row) => row.month === month)?.count ?? 0),
      })),
    },
    topEarners,
    commissionDue,
    needsYouToday,
  };
}

module.exports = { getDashboard };
