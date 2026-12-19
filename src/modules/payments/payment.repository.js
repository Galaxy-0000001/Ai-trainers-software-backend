/** SQL for the `payments` table. Every payment is a Greenlite payment. */
const { pool } = require('../../config/db');

const nullableNumber = (value) => (value === null || value === undefined ? null : Number(value));

function toPayment(row) {
  return {
    id: row.id,
    trainerId: row.trainer_id,
    withdrawalAmount: row.withdrawal_amount, // INR
    withdrawalAmountUsd: row.withdrawal_amount_usd,
    withdrawalCurrency: row.withdrawal_currency,
    exchangeRate: nullableNumber(row.exchange_rate),
    tasksPaid: row.tasks_paid,
    withdrawalDate: row.withdrawal_date, // only on payments saved before dates moved to the bank step
    receivedAmount: row.received_amount,
    receivedDate: row.received_date,
    commissionPaid: Boolean(row.commission_paid),
    commissionPercent: nullableNumber(row.commission_percent),
    commissionAmount: row.commission_amount,
    commissionPaidDate: row.commission_paid_date,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

/** Newest first. Payment numbers (1st, 2nd...) follow the order they were entered. */
async function findByTrainer(trainerId) {
  const [rows] = await pool.query('SELECT * FROM payments WHERE trainer_id = ? ORDER BY id DESC', [trainerId]);
  return rows.map(toPayment);
}

async function findById(trainerId, paymentId) {
  const [rows] = await pool.query('SELECT * FROM payments WHERE id = ? AND trainer_id = ?', [
    paymentId,
    trainerId,
  ]);
  return rows[0] ? toPayment(rows[0]) : null;
}

/** How many of this trainer's payments were entered up to and including this one. */
async function positionOf(trainerId, paymentId) {
  const [[row]] = await pool.query('SELECT COUNT(*) AS position FROM payments WHERE trainer_id = ? AND id <= ?', [
    trainerId,
    paymentId,
  ]);
  return Number(row.position);
}

/** Totals for the summary cards. */
async function summarizeByTrainer(trainerId) {
  const [rows] = await pool.query(
    `SELECT
       COUNT(*)                                       AS paymentCount,
       COALESCE(SUM(withdrawal_amount), 0)            AS totalWithdrawn,
       COALESCE(SUM(withdrawal_amount_usd), 0)        AS totalWithdrawnUsd,
       COALESCE(SUM(tasks_paid), 0)                   AS totalTasksPaid,
       COALESCE(SUM(received_amount), 0)              AS totalReceived,
       COALESCE(SUM(CASE WHEN commission_paid = 1 THEN commission_amount END), 0)
                                                      AS totalCommissionPaid,
       COALESCE(SUM(commission_paid = 0), 0)          AS unpaidCommissionCount
     FROM payments
     WHERE trainer_id = ?`,
    [trainerId],
  );
  return {
    ...rows[0],
    totalTasksPaid: Number(rows[0].totalTasksPaid),
    unpaidCommissionCount: Number(rows[0].unpaidCommissionCount),
  };
}

const COLUMNS = [
  ['withdrawal_amount', 'withdrawalAmountInr'],
  ['withdrawal_amount_usd', 'withdrawalAmountUsd'],
  ['withdrawal_currency', 'withdrawalCurrency'],
  ['exchange_rate', 'exchangeRate'],
  ['tasks_paid', 'tasksPaid'],
  ['received_amount', 'receivedAmount'],
  ['received_date', 'receivedDate'],
  ['commission_paid', 'commissionPaid'],
  ['commission_percent', 'commissionPercent'],
  ['commission_amount', 'commissionAmount'],
  ['commission_paid_date', 'commissionPaidDate'],
  ['notes', 'notes'],
];

const valuesOf = (payment) => COLUMNS.map(([, key]) => payment[key]);

/** `payment` holds withdrawalAmountInr and withdrawalAmountUsd as typed in. */
async function create(trainerId, payment) {
  const [result] = await pool.query(
    `INSERT INTO payments (trainer_id, ${COLUMNS.map(([column]) => column).join(', ')})
     VALUES (?, ${COLUMNS.map(() => '?').join(', ')})`,
    [trainerId, ...valuesOf(payment)],
  );
  return result.insertId;
}

async function update(paymentId, payment) {
  await pool.query(
    `UPDATE payments SET ${COLUMNS.map(([column]) => `${column} = ?`).join(', ')} WHERE id = ?`,
    [...valuesOf(payment), paymentId],
  );
}

async function updateCommission(paymentId, commission) {
  await pool.query(
    `UPDATE payments SET commission_paid = ?, commission_percent = ?, commission_amount = ?, commission_paid_date = ?
     WHERE id = ?`,
    [
      commission.commissionPaid,
      commission.commissionPercent,
      commission.commissionAmount,
      commission.commissionPaidDate,
      paymentId,
    ],
  );
}

async function remove(paymentId) {
  await pool.query('DELETE FROM payments WHERE id = ?', [paymentId]);
}

module.exports = {
  findByTrainer,
  findById,
  positionOf,
  summarizeByTrainer,
  create,
  update,
  updateCommission,
  remove,
};
