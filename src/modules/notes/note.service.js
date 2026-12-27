const AppError = require('../../utils/AppError');
const repository = require('./note.repository');

async function list(adminId, filters) {
  return repository.list(adminId, filters);
}

async function create(adminId, note) {
  const id = await repository.create(adminId, note);
  return repository.findById(adminId, id);
}

async function update(adminId, noteId, note) {
  if (!await repository.update(adminId, noteId, note)) {
    throw AppError.notFound('Note not found');
  }
  return repository.findById(adminId, noteId);
}

async function setStatus(adminId, noteId, status) {
  if (!await repository.setStatus(adminId, noteId, status)) {
    throw AppError.notFound('Note not found');
  }
  return repository.findById(adminId, noteId);
}

async function remove(adminId, noteId) {
  if (!await repository.remove(adminId, noteId)) {
    throw AppError.notFound('Note not found');
  }
}

module.exports = { list, create, update, setStatus, remove };
