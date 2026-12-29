const AppError = require('../../utils/AppError');
const repository = require('./hospitalLead.repository');

async function list(search, status) {
  return repository.list(search, status);
}

async function create(hospitalLead) {
  const id = await repository.create(hospitalLead);
  return repository.findById(id);
}

async function update(id, hospitalLead) {
  if (!await repository.update(id, hospitalLead)) {
    throw AppError.notFound('Hospital lead not found');
  }
  return repository.findById(id);
}

async function remove(id) {
  if (!await repository.remove(id)) {
    throw AppError.notFound('Hospital lead not found');
  }
}

module.exports = { list, create, update, remove };
