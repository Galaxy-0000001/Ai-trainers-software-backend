const AppError = require('../../utils/AppError');
const repository = require('./whatsappTemplate.repository');

async function list(adminId) {
  return repository.list(adminId);
}

async function create(adminId, template) {
  const id = await repository.create(adminId, template);
  return repository.findById(adminId, id);
}

async function update(adminId, templateId, template) {
  if (!await repository.update(adminId, templateId, template)) {
    throw AppError.notFound('WhatsApp template not found');
  }
  return repository.findById(adminId, templateId);
}

async function remove(adminId, templateId) {
  if (!await repository.remove(adminId, templateId)) {
    throw AppError.notFound('WhatsApp template not found');
  }
}

module.exports = { list, create, update, remove };
