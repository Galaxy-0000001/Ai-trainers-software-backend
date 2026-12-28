/** SQL for the `trainers` table. Converts snake_case rows to camelCase objects. */
const { pool } = require('../../config/db');

function toTrainer(row) {
  return {
    id: row.id,
    trainerCode: row.trainer_code,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    status: row.status,
    referralName: row.referral_name,
    linkedinId: row.linkedin_id,
    description: row.description,
    optional1: row.optional_1,
    optional2: row.optional_2,
    checkInNumber: row.check_in_number,
    checkInStatus: row.check_in_status ?? 'pending',
    checkInDate: row.check_in_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastPaymentStatus: row.last_payment_status ?? 'no_payment',
    latestBankReceived: row.latest_received_amount,
    latestBankReceivedDate: row.latest_received_date,
    latestCommissionPaid: Boolean(row.latest_commission_paid),
    latestCommissionAmount: row.latest_commission_amount,
    latestWeekStartDate: row.latest_week_start_date,
    latestWeekEndDate: row.latest_week_end_date,
    latestWorkStatus: row.latest_work_status,
  };
}

function toColumns(trainer) {
  return [
    trainer.trainerCode,
    trainer.name,
    trainer.email,
    trainer.phone,
    trainer.role,
    trainer.status,
    trainer.referralName,
    trainer.linkedinId,
    trainer.description,
    trainer.optional1,
    trainer.optional2,
  ];
}

async function findAll({ search, status, paymentStatus, weekCovered, weekStart, weekEnd } = {}) {
  const conditions = [];
  const params = [];

  if (search) {
    const like = `%${search}%`;
    conditions.push('(t.trainer_code LIKE ? OR t.name LIKE ? OR t.phone LIKE ? OR t.email LIKE ?)');
    params.push(like, like, like, like);
  }
  if (status) {
    conditions.push('t.status = ?');
    params.push(status);
  }
  if (weekCovered || (weekStart && weekEnd)) {
    conditions.push("t.status = 'work_assigned'");
    const operator = weekCovered === 'not_covered' ? 'NOT EXISTS' : 'EXISTS';
    const weekConditions = [
      'pw.trainer_id = t.id',
      'pw.week_start_date IS NOT NULL',
      'pw.week_end_date IS NOT NULL',
    ];
    const weekParams = [];
    if (weekStart && weekEnd) {
      weekConditions.push('pw.week_start_date = ?', 'pw.week_end_date = ?');
      weekParams.push(weekStart, weekEnd);
    }
    conditions.push(`${operator} (
      SELECT 1 FROM payments pw
      WHERE ${weekConditions.join(' AND ')}
    )`);
    params.push(...weekParams);
  }

  const where = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
  const sql = `SELECT t.*,
    (
      SELECT CASE
        WHEN p.commission_paid = 1 THEN 'received'
        ELSE 'waiting'
      END
      FROM payments p
      WHERE p.trainer_id = t.id
      ORDER BY p.id DESC
      LIMIT 1
    ) AS last_payment_status,
    (
      SELECT p.received_amount
      FROM payments p
      WHERE p.trainer_id = t.id
      ORDER BY p.id DESC
      LIMIT 1
    ) AS latest_received_amount,
    (
      SELECT p.received_date
      FROM payments p
      WHERE p.trainer_id = t.id
      ORDER BY p.id DESC
      LIMIT 1
    ) AS latest_received_date,
    (
      SELECT p.commission_paid
      FROM payments p
      WHERE p.trainer_id = t.id
      ORDER BY p.id DESC
      LIMIT 1
    ) AS latest_commission_paid,
    (
      SELECT p.commission_amount
      FROM payments p
      WHERE p.trainer_id = t.id
      ORDER BY p.id DESC
      LIMIT 1
    ) AS latest_commission_amount,
    (
      SELECT p.week_start_date
      FROM payments p
      WHERE p.trainer_id = t.id
        AND p.week_start_date IS NOT NULL
        AND p.week_end_date IS NOT NULL
      ORDER BY p.id DESC
      LIMIT 1
    ) AS latest_week_start_date,
    (
      SELECT p.week_end_date
      FROM payments p
      WHERE p.trainer_id = t.id
        AND p.week_start_date IS NOT NULL
        AND p.week_end_date IS NOT NULL
      ORDER BY p.id DESC
      LIMIT 1
    ) AS latest_week_end_date,
    (
      SELECT p.work_status
      FROM payments p
      WHERE p.trainer_id = t.id
      ORDER BY p.id DESC
      LIMIT 1
    ) AS latest_work_status
    FROM trainers t${where} ORDER BY t.id ASC`;
  const [rows] = await pool.query(sql, params);
  const trainers = rows.map(toTrainer);
  if (['waiting', 'received', 'no_payment'].includes(paymentStatus)) {
    return trainers.filter((trainer) => trainer.lastPaymentStatus === paymentStatus);
  }
  return trainers;
}

async function findById(id, db = pool) {
  const [rows] = await db.query('SELECT * FROM trainers WHERE id = ?', [id]);
  return rows[0] ? toTrainer(rows[0]) : null;
}

async function create(trainer, db = pool) {
  const [result] = await db.query(
    `INSERT INTO trainers
       (trainer_code, name, email, phone, role, status, referral_name, linkedin_id,
        description, optional_1, optional_2)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    toColumns(trainer),
  );
  return result.insertId;
}

async function update(id, trainer, db = pool) {
  await db.query(
    `UPDATE trainers SET
       trainer_code = ?, name = ?, email = ?, phone = ?, role = ?, status = ?,
       referral_name = ?, linkedin_id = ?, description = ?, optional_1 = ?, optional_2 = ?
     WHERE id = ?`,
    [...toColumns(trainer), id],
  );
}

async function updateLinkedinId(id, linkedinId, db = pool) {
  await db.query('UPDATE trainers SET linkedin_id = ? WHERE id = ?', [linkedinId, id]);
}

async function updateCheckIn(id, checkIn, db = pool) {
  await db.query(
    `UPDATE trainers SET
       check_in_number = ?, check_in_status = ?, check_in_date = ?
     WHERE id = ?`,
    [checkIn.checkInNumber, checkIn.checkInStatus, checkIn.checkInDate, id],
  );
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM trainers WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

/** Every trainer ID, newest trainer first. Used to work out the next ID in sequence. */
async function listCodes() {
  const [rows] = await pool.query('SELECT trainer_code FROM trainers ORDER BY id DESC');
  return rows.map((row) => row.trainer_code);
}

module.exports = { listCodes, findAll, findById, create, update, updateLinkedinId, updateCheckIn, remove };
