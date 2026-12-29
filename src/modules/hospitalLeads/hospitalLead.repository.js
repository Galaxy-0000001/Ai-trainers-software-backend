const { pool } = require('../../config/db');

function toHospitalLead(row) {
  return {
    id: row.id,
    hospitalId: row.hospital_id,
    hospitalName: row.hospital_name,
    hospitalType: row.hospital_type,
    phone: row.phone,
    doctorName: row.doctor_name,
    email: row.email,
    pincode: row.pincode,
    address: row.address,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function list(search, status) {
  const conditions = [];
  const params = [];
  if (search) {
    conditions.push('(hospital_id LIKE ? OR hospital_name LIKE ? OR hospital_type LIKE ? OR phone LIKE ? OR doctor_name LIKE ? OR email LIKE ? OR pincode LIKE ? OR address LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like, like, like, like, like, like);
  }
  if (status) {
    conditions.push('status = ?');
    params.push(status);
  }
  const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT * FROM hospital_leads${where} ORDER BY created_at DESC, id DESC`,
    params,
  );
  return rows.map(toHospitalLead);
}

async function findById(id) {
  const [rows] = await pool.query('SELECT * FROM hospital_leads WHERE id = ?', [id]);
  return rows[0] ? toHospitalLead(rows[0]) : null;
}

async function create(hospitalLead) {
  const [result] = await pool.query(
    `INSERT INTO hospital_leads (
       hospital_id, hospital_name, hospital_type, phone, doctor_name, email, pincode, address, status
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      hospitalLead.hospitalId,
      hospitalLead.hospitalName,
      hospitalLead.hospitalType,
      hospitalLead.phone,
      hospitalLead.doctorName,
      hospitalLead.email,
      hospitalLead.pincode,
      hospitalLead.address,
      hospitalLead.status,
    ],
  );
  return result.insertId;
}

async function update(id, hospitalLead) {
  const [result] = await pool.query(
    `UPDATE hospital_leads
     SET hospital_id = ?, hospital_name = ?, hospital_type = ?, phone = ?, doctor_name = ?,
         email = ?, pincode = ?, address = ?, status = ?
     WHERE id = ?`,
    [
      hospitalLead.hospitalId,
      hospitalLead.hospitalName,
      hospitalLead.hospitalType,
      hospitalLead.phone,
      hospitalLead.doctorName,
      hospitalLead.email,
      hospitalLead.pincode,
      hospitalLead.address,
      hospitalLead.status,
      id,
    ],
  );
  return result.affectedRows > 0 || Boolean(await findById(id));
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM hospital_leads WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = { list, findById, create, update, remove };
