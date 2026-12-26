/**
 * Leads are people who may become trainers.
 * Converting a lead creates a trainer (from the full trainer form)
 * and links the lead to it, in one transaction.
 */
const bcrypt = require('bcryptjs');
const { withTransaction } = require('../../config/db');
const AppError = require('../../utils/AppError');
const trainerService = require('../trainers/trainer.service');
const leadRepository = require('./lead.repository');
const { LEAD_STATUSES } = require('../../utils/constants');

async function listLeads(filters) {
  return leadRepository.findAll(filters);
}

async function getLead(id) {
  const lead = await leadRepository.findById(id);
  if (!lead) throw AppError.notFound('Lead not found');
  return lead;
}

const hashPassword = (password) => (password ? bcrypt.hash(password, 10) : null);

async function createLead(input) {
  const id = await leadRepository.create(input, await hashPassword(input.password));
  return getLead(id);
}

async function registerLead(input) {
  const email = input.email.trim().toLowerCase();
  if (await leadRepository.findByEmail(email)) {
    throw AppError.badRequest('A lead with this email already exists');
  }

  let id;
  try {
    id = await leadRepository.create(
      {
        ...input,
        email,
        status: LEAD_STATUSES[0],
      },
      await hashPassword(input.password),
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw AppError.badRequest('A lead with this email already exists');
    }
    throw error;
  }
  return getLead(id);
}

/** An empty password keeps the lead's current one. */
async function updateLead(id, input) {
  await getLead(id);
  await leadRepository.update(id, input, await hashPassword(input.password));
  return getLead(id);
}

async function deleteLead(id) {
  await getLead(id);
  await leadRepository.remove(id);
}

/** Creates a trainer from the lead. `trainerInput` is the full trainer form. */
async function convertLead(id, trainerInput) {
  const trainerId = await withTransaction(async (db) => {
    const lead = await leadRepository.findById(id, db, { forUpdate: true });
    if (!lead) throw AppError.notFound('Lead not found');
    if (lead.isConverted) throw new AppError(409, 'This lead has already been converted to a trainer');

    const newTrainerId = await trainerService.insertTrainer(db, trainerInput);
    await leadRepository.markConverted(db, id, newTrainerId);
    return newTrainerId;
  });

  return trainerService.getTrainer(trainerId);
}

module.exports = { listLeads, getLead, createLead, registerLead, updateLead, deleteLead, convertLead };
