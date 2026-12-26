/** Read-only aggregate queries for the admin dashboard. */
const { pool } = require('../../config/db');

async function countTrainersBy(column) {
  // column is chosen by our code, never by the user
  const [rows] = await pool.query(`SELECT ${column} AS value, COUNT(*) AS count FROM trainers GROUP BY ${column}`);
  return rows;
}

async function leadTotals() {
  const [[row]] = await pool.query(
    `SELECT COUNT(*) AS total, COALESCE(SUM(converted_at IS NOT NULL), 0) AS converted FROM leads`,
  );
  return { total: Number(row.total), converted: Number(row.converted) };
}

async function paymentTotals() {
  const [[row]] = await pool.query(
    `SELECT
       COALESCE(SUM(withdrawal_amount), 0) AS totalWithdrawn,
       COALESCE(SUM(received_amount), 0)   AS totalReceived,
       COALESCE(SUM(CASE WHEN commission_paid = 1 THEN commission_amount END), 0) AS totalCommissionPaid,
       COALESCE(SUM(commission_paid = 0 AND received_amount IS NOT NULL), 0)      AS awaitingCommissionCount
     FROM payments`,
  );
  return { ...row, awaitingCommissionCount: Number(row.awaitingCommissionCount) };
}

async function needsYouToday() {
  const [[row]] = await pool.query(
    `SELECT
       COALESCE(SUM(p.approved_amount IS NOT NULL AND p.received_amount IS NULL), 0) AS paymentsToFollowUp,
       COALESCE(SUM(t.check_in_status = 'pending'), 0) AS checkInsDue
     FROM trainers t
     LEFT JOIN payments p ON p.id = (
       SELECT latest.id
       FROM payments latest
       WHERE latest.trainer_id = t.id
       ORDER BY latest.id DESC
       LIMIT 1
     )`,
  );
  return {
    paymentsToFollowUp: Number(row.paymentsToFollowUp),
    checkInsDue: Number(row.checkInsDue),
  };
}

/**
 * Money per month since `fromDate` ('YYYY-MM-01'). A payment counts in the month
 * of its withdrawal date (older entries), else its bank date, else when it was saved.
 */
const PAYMENT_DATE = 'COALESCE(withdrawal_date, received_date, DATE(created_at))';

async function monthlyPayments(fromDate) {
  const [rows] = await pool.query(
    `SELECT
       DATE_FORMAT(COALESCE(withdrawal_date, DATE(created_at)), '%Y-%m') AS month,
       SUM(withdrawal_amount)                 AS withdrawn,
       COALESCE(SUM(received_amount), 0)      AS received,
       COALESCE(SUM(CASE WHEN commission_paid = 1 THEN commission_amount END), 0) AS commission
     FROM payments
    WHERE COALESCE(withdrawal_date, DATE(created_at)) >= ?
     GROUP BY month`,
    [fromDate],
  );
  return rows;
}

/** New rows per month since `fromDate`, for `trainers` or `leads`. */
async function monthlyCreated(table, fromDate) {
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS count
     FROM ${table}
     WHERE created_at >= ?
     GROUP BY month`,
    [fromDate],
  );
  return rows;
}

async function topEarners(limit = 5) {
  const [rows] = await pool.query(
    `SELECT t.id, t.name, t.trainer_code AS trainerCode,
            SUM(p.withdrawal_amount)            AS withdrawn,
            COALESCE(SUM(p.received_amount), 0) AS received
     FROM payments p
     JOIN trainers t ON t.id = p.trainer_id
     GROUP BY t.id, t.name, t.trainer_code
     ORDER BY withdrawn DESC
     LIMIT ?`,
    [limit],
  );
  return rows;
}

/** Trainers whose bank payments still have no commission recorded. */
async function commissionDue(limit = 5) {
  const [rows] = await pool.query(
    `SELECT t.id, t.name, t.trainer_code AS trainerCode,
            COUNT(*)               AS payments,
            SUM(p.received_amount) AS received
     FROM payments p
     JOIN trainers t ON t.id = p.trainer_id
     WHERE p.commission_paid = 0 AND p.received_amount IS NOT NULL
     GROUP BY t.id, t.name, t.trainer_code
     ORDER BY received DESC
     LIMIT ?`,
    [limit],
  );
  return rows.map((row) => ({ ...row, payments: Number(row.payments) }));
}

async function projectTotals() {
  const [[row]] = await pool.query(
    `SELECT
       COUNT(*)                            AS total,
       COALESCE(SUM(status = 'active'), 0) AS active,
       COALESCE(SUM(tasks_completed), 0)   AS tasksCompleted,
       COALESCE(SUM(tasks_paid), 0)        AS tasksPaid,
       COALESCE(SUM(amount_received), 0)   AS amountReceived
     FROM projects`,
  );
  return Object.fromEntries(Object.entries(row).map(([key, value]) => [key, Number(value)]));
}

module.exports = {
  countTrainersBy,
  leadTotals,
  paymentTotals,
  monthlyPayments,
  monthlyCreated,
  topEarners,
  commissionDue,
  projectTotals,
  needsYouToday,
};
