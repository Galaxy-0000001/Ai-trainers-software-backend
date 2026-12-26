/**
 * Two kinds of login:
 *  - admin:   email + password from the `admins` table (bcrypt hash)
 *  - trainer: their Greenlite email + password (stored encrypted)
 *  - lead:    email + password the admin set on the lead (bcrypt hash)
 * Both return a JWT that carries { sub: id, role }.
 */
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { jwt: jwtConfig } = require('../../config/env');
const AppError = require('../../utils/AppError');
const { decrypt, safeEqual } = require('../../utils/crypto');
const { ROLES } = require('../../utils/constants');
const adminRepository = require('./admin.repository');
const leadRepository = require('../leads/lead.repository');
const accountRepository = require('../trainers/platformAccount.repository');
const trainerRepository = require('../trainers/trainer.repository');

const WRONG_LOGIN = 'Email or password is incorrect';

function issueToken(id, role) {
  return jwt.sign({ role }, jwtConfig.secret, {
    subject: String(id),
    expiresIn: jwtConfig.expiresIn,
  });
}

async function loginAdmin({ email, password }) {
  const admin = await adminRepository.findByEmail(email);
  const valid = admin && (await bcrypt.compare(password, admin.password_hash));
  if (!valid) throw AppError.unauthorized(WRONG_LOGIN);

  return {
    token: issueToken(admin.id, ROLES.ADMIN),
    user: { id: admin.id, name: admin.name, email: admin.email, role: ROLES.ADMIN },
  };
}

async function loginTrainer({ email, password }) {
  const account = await accountRepository.findByPlatformEmail('greenlite', email);
  const valid = account && safeEqual(password, decrypt(account.passwordEncrypted));
  if (!valid) throw AppError.unauthorized(WRONG_LOGIN);

  const trainer = await trainerRepository.findById(account.trainerId);
  return {
    token: issueToken(trainer.id, ROLES.TRAINER),
    user: toTrainerUser(trainer),
  };
}

async function loginLead({ email, password }) {
  const lead = await leadRepository.findForLogin(email.trim().toLowerCase());
  const valid = lead?.passwordHash && (await bcrypt.compare(password, lead.passwordHash));
  if (!valid) throw AppError.unauthorized(WRONG_LOGIN);
  if (lead.isConverted) {
    throw AppError.unauthorized('You are now an AI trainer. Please log in as AI Trainer with your Greenlite email.');
  }

  return { token: issueToken(lead.id, ROLES.LEAD), user: toLeadUser(lead) };
}

const toLeadUser = (lead) => ({ id: lead.id, name: lead.name, email: lead.email, role: ROLES.LEAD });

/** Who is logged in right now (used when the frontend reloads). */
async function getCurrentUser({ id, role }) {
  if (role === ROLES.ADMIN) {
    const admin = await adminRepository.findById(id);
    if (!admin) throw AppError.unauthorized();
    return { ...admin, role };
  }

  if (role === ROLES.LEAD) {
    const lead = await leadRepository.findById(id);
    if (!lead || lead.isConverted) throw AppError.unauthorized();
    return toLeadUser(lead);
  }

  const trainer = await trainerRepository.findById(id);
  if (!trainer) throw AppError.unauthorized();
  return toTrainerUser(trainer);
}

function toTrainerUser(trainer) {
  return { id: trainer.id, name: trainer.name, email: trainer.email, role: ROLES.TRAINER };
}

module.exports = { loginAdmin, loginTrainer, loginLead, getCurrentUser };
