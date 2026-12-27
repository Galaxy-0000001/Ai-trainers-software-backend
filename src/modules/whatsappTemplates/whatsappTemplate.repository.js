const { pool } = require('../../config/db');

function toTemplate(row) {
  return {
    id: row.id,
    adminId: row.admin_id,
    name: row.name,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function list(adminId) {
  const [rows] = await pool.query(
    'SELECT * FROM whatsapp_templates WHERE admin_id = ? ORDER BY name ASC, id DESC',
    [adminId],
  );
  return rows.map(toTemplate);
}

async function findById(adminId, templateId) {
  const [rows] = await pool.query(
    'SELECT * FROM whatsapp_templates WHERE id = ? AND admin_id = ?',
    [templateId, adminId],
  );
  return rows[0] ? toTemplate(rows[0]) : null;
}

async function create(adminId, template) {
  const [result] = await pool.query(
    'INSERT INTO whatsapp_templates (admin_id, name, description) VALUES (?, ?, ?)',
    [adminId, template.name, template.description],
  );
  return result.insertId;
}

async function update(adminId, templateId, template) {
  const [result] = await pool.query(
    `UPDATE whatsapp_templates
     SET name = ?, description = ?
     WHERE id = ? AND admin_id = ?`,
    [template.name, template.description, templateId, adminId],
  );
  return result.affectedRows > 0;
}

async function remove(adminId, templateId) {
  const [result] = await pool.query(
    'DELETE FROM whatsapp_templates WHERE id = ? AND admin_id = ?',
    [templateId, adminId],
  );
  return result.affectedRows > 0;
}

module.exports = { list, findById, create, update, remove };
