/**
 * Business rules for trainers. A trainer is saved together with their
 * platform accounts in one transaction, so we never store half a trainer.
 */
const { withTransaction } = require('../../config/db');
const AppError = require('../../utils/AppError');
const { encrypt, decrypt } = require('../../utils/crypto');
const { PLATFORMS, ROLES } = require('../../utils/constants');
const trainerRepository = require('./trainer.repository');
const accountRepository = require('./platformAccount.repository');

async function listTrainers({ search, status, paymentStatus, weekCovered, weekStart, weekEnd }) {
  return trainerRepository.findAll({ search, status, paymentStatus, weekCovered, weekStart, weekEnd });
}

/** Trainer + their platform logins (passwords decrypted for display). */
const DEFAULT_PREFIX = 'AIT-';
const DEFAULT_DIGITS = 3;

/**
 * The next trainer ID in sequence. Follows the pattern of the newest ID that ends
 * in a number ("AIT-007" -> "AIT-008"), continuing from the highest number that
 * uses the same prefix and keeping its zero padding. First trainer: AIT-001.
 */
async function getNextTrainerCode() {
  const codes = await trainerRepository.listCodes();
  const numbered = codes.map((code) => code.match(/^(.*?)(\d+)$/)).filter(Boolean);
  const taken = new Set(codes.map((code) => code.toLowerCase()));

  const prefix = numbered[0]?.[1] ?? DEFAULT_PREFIX;
  const samePrefix = numbered.filter((match) => match[1].toLowerCase() === prefix.toLowerCase());
  const digits = samePrefix[0]?.[2].length ?? DEFAULT_DIGITS;
  let next = Math.max(0, ...samePrefix.map((match) => Number(match[2]))) + 1;

  let code = `${prefix}${String(next).padStart(digits, '0')}`;
  while (taken.has(code.toLowerCase())) {
    next += 1;
    code = `${prefix}${String(next).padStart(digits, '0')}`;
  }
  return code;
}

async function getTrainer(id) {
  const trainer = await trainerRepository.findById(id);
  if (!trainer) throw AppError.notFound('Trainer not found');

  const accounts = await accountRepository.findByTrainerId(id);
  for (const platform of PLATFORMS) {
    const account = accounts.find((item) => item.platform === platform);
    trainer[platform] = account
      ? { email: account.email, password: decrypt(account.passwordEncrypted) }
      : null;
  }

  return trainer;
}

async function createTrainer(input) {
  const id = await withTransaction((db) => insertTrainer(db, input));
  return getTrainer(id);
}

/**
 * Saves a new trainer and their platform logins on an open transaction.
 * Also used when a lead is converted into a trainer.
 */
async function insertTrainer(db, input) {
  const trainerId = await trainerRepository.create(input, db);
  await saveAccounts(db, trainerId, input);
  return trainerId;
}

async function updateTrainer(id, input, user) {
  if (user?.role === ROLES.TRAINER) {
    return updateTrainerSelf(id, input);
  }

  await withTransaction(async (db) => {
    const existing = await trainerRepository.findById(id, db);
    if (!existing) throw AppError.notFound('Trainer not found');

    await trainerRepository.update(id, input, db);
    await saveAccounts(db, id, input);
  });
  return getTrainer(id);
}

async function updateTrainerCheckIn(id, input) {
  const existing = await trainerRepository.findById(id);
  if (!existing) throw AppError.notFound('Trainer not found');

  await trainerRepository.updateCheckIn(id, input);
  return getTrainer(id);
}

async function updateTrainerSelf(id, input) {
  await withTransaction(async (db) => {
    const existing = await trainerRepository.findById(id, db);
    if (!existing) throw AppError.notFound('Trainer not found');

    if (Object.prototype.hasOwnProperty.call(input, 'linkedinId')) {
      await trainerRepository.updateLinkedinId(id, input.linkedinId, db);
    }

    const accounts = await accountRepository.findByTrainerId(id, db);
    for (const platform of PLATFORMS) {
      const password = input[platform]?.password;
      if (!password) continue;

      const account = accounts.find((item) => item.platform === platform);
      if (!account) {
        throw AppError.badRequest(`The ${platform} account has not been set`);
      }

      await accountRepository.updatePassword(db, {
        trainerId: id,
        platform,
        passwordEncrypted: encrypt(password),
      });
    }
  });
  return getTrainer(id);
}

async function deleteTrainer(id) {
  const deleted = await trainerRepository.remove(id);
  if (!deleted) throw AppError.notFound('Trainer not found');
}

/**
 * Saves the Greenlite and Hirepower logins from the form.
 *  - account is null           -> remove it (only allowed for Hirepower)
 *  - password given            -> save email + new password
 *  - password empty (on edit)  -> keep the old password, update the email
 */
async function saveAccounts(db, trainerId, input) {
  const existingAccounts = await accountRepository.findByTrainerId(trainerId, db);

  for (const platform of PLATFORMS) {
    const account = input[platform];
    const exists = existingAccounts.some((item) => item.platform === platform);

    if (!account) {
      if (exists) await accountRepository.remove(db, { trainerId, platform });
      continue;
    }

    if (account.password) {
      await accountRepository.upsert(db, {
        trainerId,
        platform,
        email: account.email,
        passwordEncrypted: encrypt(account.password),
      });
    } else if (exists) {
      await accountRepository.updateEmail(db, { trainerId, platform, email: account.email });
    } else {
      throw AppError.badRequest(`Please enter a password for the ${platform} account`);
    }
  }
}

module.exports = {
  getNextTrainerCode,
  listTrainers,
  getTrainer,
  createTrainer,
  insertTrainer,
  updateTrainer,
  updateTrainerCheckIn,
  deleteTrainer,
};
