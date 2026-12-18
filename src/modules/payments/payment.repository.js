/** SQL for the `payments` table. Every payment is a Greenlite payment. */
const { pool } = require('../../config/db');

function toPayment(row) {
  return {
    id: row.id,
    trainerId: row.trainer_id,
    withdrawalAmount: row.withdrawal_amount,
    withdrawalDate: row.withdrawal_date,
    receivedAmount: row.received_amount,
    receivedDate: row.received_date,
    commissionPaid: Boolean(row.commission_paid),
    commissionAmount: row.commission_amount,
    commissionPaidDate: row.commission_paid_date,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

async function findByTrainer(trainerId) {
  const [rows] = await pool.query(
    'SELECT * FROM payments WHERE trainer_id = ? ORDER BY withdrawal_date DESC, id DESC',
    [trainerId],
  );
  return rows.map(toPayment);
}

async function findById(trainerId, paymentId) {
  const [rows] = await pool.query('SELECT * FROM payments WHERE id = ? AND trainer_id = ?', [
    paymentId,
    trainerId,
  ]);
  return rows[0] ? toPayment(rows[0]) : null;
}

/** Totals for the summary cards. */
async function summarizeByTrainer(trainerId) {
  const [rows] = await pool.query(
    `SELECT
       COUNT(*)                                       AS paymentCount,
       COALESCE(SUM(withdrawal_amount), 0)            AS totalWithdrawn,
       COALESCE(SUM(received_amount), 0)              AS totalReceived,
       COALESCE(SUM(CASE WHEN commission_paid = 1 THEN commission_amount END), 0)
                                                      AS totalCommissionPaid,
       COALESCE(SUM(commission_paid = 0), 0)          AS unpaidCommissionCount
     FROM payments
     WHERE trainer_id = ?`,
    [trainerId],
  );
  return { ...rows[0], unpaidCommissionCount: Number(rows[0].unpaidCommissionCount) };
}

async function create(trainerId, payment) {
  const [result] = await pool.query(
    `INSERT INTO payments
       (trainer_id, withdrawal_amount, withdrawal_date, received_amount, received_date,
        commission_paid, commission_amount, commission_paid_date, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      trainerId,
      payment.withdrawalAmount,
      payment.withdrawalDate,
      payment.receivedAmount,
      payment.receivedDate,
      payment.commissionPaid,
      payment.commissionAmount,
      payment.commissionPaidDate,
      payment.notes,
    ],
  );
  return result.insertId;
}

async function update(paymentId, payment) {
  await pool.query(
    `UPDATE payments SET
       withdrawal_amount = ?, withdrawal_date = ?, received_amount = ?,
       received_date = ?, commission_paid = ?, commission_amount = ?,
       commission_paid_date = ?, notes = ?
     WHERE id = ?`,
    [
      payment.withdrawalAmount,
      payment.withdrawalDate,
      payment.receivedAmount,
      payment.receivedDate,
      payment.commissionPaid,
      payment.commissionAmount,
      payment.commissionPaidDate,
      payment.notes,
      paymentId,
    ],
  );
}

async function updateCommission(paymentId, commission) {
  await pool.query(
    `UPDATE payments SET commission_paid = ?, commission_amount = ?, commission_paid_date = ?
     WHERE id = ?`,
    [commission.commissionPaid, commission.commissionAmount, commission.commissionPaidDate, paymentId],
  );
}

async function remove(paymentId) {
  await pool.query('DELETE FROM payments WHERE id = ?', [paymentId]);
}

module.exports = {
  findByTrainer,
  findById,
  summarizeByTrainer,
  create,
  update,
  updateCommission,
  remove,
};
