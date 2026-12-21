/** SQL for the `payments` table. Every payment is a Greenlite payment. */
const { pool } = require('../../config/db');
const AppError = require('../../utils/AppError');

const paymentSelect = `SELECT p.*,
  (SELECT COUNT(*) + 1 FROM payments earlier
   WHERE earlier.trainer_id = p.trainer_id
     AND (earlier.created_at < p.created_at OR (earlier.created_at = p.created_at AND earlier.id < p.id))) AS payment_number,
  EXISTS (SELECT 1 FROM payment_attachments a WHERE a.payment_id = p.id) AS has_attachment
  FROM payments p`;

function parseImageData(dataUrl) {
  if (!dataUrl) return null;
  const match = /^data:(image\/(?:jpeg|png|gif|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) throw AppError.badRequest('Choose a supported image file');

  const imageData = Buffer.from(match[2], 'base64');
  const valid = {
    'image/jpeg': imageData.length >= 3 && imageData[0] === 0xff && imageData[1] === 0xd8 && imageData[2] === 0xff,
    'image/png': imageData.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    'image/gif': imageData.subarray(0, 3).toString() === 'GIF',
    'image/webp': imageData.subarray(0, 4).toString() === 'RIFF' && imageData.subarray(8, 12).toString() === 'WEBP',
  }[match[1]];
  if (!valid) throw AppError.badRequest('The selected file is not a valid image');

  return { mimeType: match[1], imageData };
}

async function saveAttachment(connection, paymentId, dataUrl) {
  if (!dataUrl) return;
  const image = parseImageData(dataUrl);
  if (!image) return;
  await connection.query(
    `INSERT INTO payment_attachments (payment_id, mime_type, image_data)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE mime_type = VALUES(mime_type), image_data = VALUES(image_data)`,
    [paymentId, image.mimeType, image.imageData],
  );
}

async function removeAttachment(connection, paymentId) {
  await connection.query('DELETE FROM payment_attachments WHERE payment_id = ?', [paymentId]);
}

const nullableNumber = (value) => (value === null || value === undefined ? null : Number(value));

function toPayment(row) {
  return {
    id: row.id,
    number: Number(row.payment_number),
    trainerId: row.trainer_id,
    withdrawalAmount: row.withdrawal_amount,
    withdrawalAmountUsd: row.withdrawal_amount_usd,
    withdrawalDate: row.withdrawal_date,
    exchangeRate: row.exchange_rate,
    tasksPaid: row.tasks_paid,
    weekStartDate: row.week_start_date,
    weekEndDate: row.week_end_date,
    approvedDate: row.approved_date,
    approvedAmountUsd: row.approved_amount_usd,
    approvedExchangeRate: row.approved_exchange_rate,
    approvedAmount: row.approved_amount,
    approvedTasks: row.approved_tasks,
    hasAttachment: Boolean(row.has_attachment),
    receivedAmount: row.received_amount,
    receivedDate: row.received_date,
    commissionPaid: Boolean(row.commission_paid),
    commissionPercent: row.commission_percent,
    commissionAmount: row.commission_amount,
    commissionPaidDate: row.commission_paid_date,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

/** Newest first. Payment numbers (1st, 2nd...) follow the order they were entered. */
async function findByTrainer(trainerId) {
  const [rows] = await pool.query(
    `${paymentSelect} WHERE p.trainer_id = ? ORDER BY p.created_at DESC, p.id DESC`,
    [trainerId],
  );
  return rows.map(toPayment);
}

async function findById(trainerId, paymentId) {
  const [rows] = await pool.query(`${paymentSelect} WHERE p.id = ? AND p.trainer_id = ?`, [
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
      COALESCE(SUM(withdrawal_amount_usd), 0)         AS totalWithdrawnUsd,
      COALESCE(SUM(tasks_paid), 0)                    AS totalTasksPaid,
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
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.query(
      `INSERT INTO payments
       (trainer_id, withdrawal_amount, withdrawal_amount_usd, exchange_rate, tasks_paid, withdrawal_date,
        week_start_date, week_end_date, approved_date, approved_amount_usd, approved_exchange_rate, approved_amount, approved_tasks, received_amount, received_date, commission_paid, commission_percent,
        commission_amount, commission_paid_date, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)` ,
      [
        trainerId,
        payment.withdrawalAmount,
        payment.withdrawalAmountUsd,
        payment.exchangeRate,
        payment.tasksPaid,
        payment.withdrawalDate,
        payment.weekStartDate,
        payment.weekEndDate,
        payment.approvedDate,
        payment.approvedAmountUsd,
        payment.approvedExchangeRate,
        payment.approvedAmount,
        payment.approvedTasks,
        payment.receivedAmount,
        payment.receivedDate,
        payment.commissionPaid,
        payment.commissionPercent,
        payment.commissionAmount,
        payment.commissionPaidDate,
        payment.notes,
      ],
    );
    await saveAttachment(connection, result.insertId, payment.attachmentData);
    await connection.commit();
    return result.insertId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function update(paymentId, payment) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      `UPDATE payments SET
       withdrawal_amount = ?, withdrawal_amount_usd = ?, exchange_rate = ?, tasks_paid = ?, withdrawal_date = ?,
      week_start_date = ?, week_end_date = ?, approved_date = ?, approved_amount_usd = ?, approved_exchange_rate = ?, approved_amount = ?, approved_tasks = ?, received_amount = ?, received_date = ?, commission_paid = ?,
       commission_percent = ?, commission_amount = ?,
       commission_paid_date = ?, notes = ?
     WHERE id = ?`,
      [
        payment.withdrawalAmount,
        payment.withdrawalAmountUsd,
        payment.exchangeRate,
        payment.tasksPaid,
        payment.withdrawalDate,
        payment.weekStartDate,
        payment.weekEndDate,
        payment.approvedDate,
        payment.approvedAmountUsd,
        payment.approvedExchangeRate,
        payment.approvedAmount,
        payment.approvedTasks,
        payment.receivedAmount,
        payment.receivedDate,
        payment.commissionPaid,
        payment.commissionPercent,
        payment.commissionAmount,
        payment.commissionPaidDate,
        payment.notes,
        paymentId,
      ],
    );
    if (payment.removeAttachment) {
      await removeAttachment(connection, paymentId);
    } else {
      await saveAttachment(connection, paymentId, payment.attachmentData);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function findAttachment(paymentId) {
  const [rows] = await pool.query(
    'SELECT mime_type AS mimeType, image_data AS imageData FROM payment_attachments WHERE payment_id = ?',
    [paymentId],
  );
  return rows[0] ?? null;
}

async function updateCommission(paymentId, commission) {
  await pool.query(
    `UPDATE payments SET commission_paid = ?, commission_percent = ?, commission_amount = ?, commission_paid_date = ?
     WHERE id = ?`,
    [commission.commissionPaid, commission.commissionPercent, commission.commissionAmount, commission.commissionPaidDate, paymentId],
  );
}

async function remove(paymentId) {
  await pool.query('DELETE FROM payments WHERE id = ?', [paymentId]);
}

module.exports = {
  findByTrainer,
  findById,
  findAttachment,
  summarizeByTrainer,
  create,
  update,
  updateCommission,
  remove,
};
