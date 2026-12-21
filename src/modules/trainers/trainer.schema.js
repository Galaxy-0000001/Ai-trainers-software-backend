const { z } = require('zod');
const { TRAINER_STATUSES, TRAINER_TYPES } = require('../../utils/constants');
const { email, optionalText } = require('../../utils/validators');

const baseFields = {
  trainerCode: z.string().trim().min(1, 'ID is required').max(50),
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: email(),
  phone: z.string().trim().min(5, 'Enter a valid phone number').max(20),
  role: z.enum(TRAINER_TYPES),
  status: z.enum(TRAINER_STATUSES),
  referralName: optionalText(100),
  linkedinId: optionalText(255),
  description: optionalText(5000),
  optional1: optionalText(255),
  optional2: optionalText(255),
};

/** On create, Greenlite login is required (the trainer logs in with it). Hirepower is optional. */
const newAccount = z.object({
  email: email(),
  password: z.string().min(1, 'Password is required').max(200),
});

/** On update, leaving the password empty keeps the current one. */
const existingAccount = z.object({
  email: email(),
  password: z.string().max(200).optional().default(''),
});

/** An empty Hirepower block ({ email: '', password: '' }) means "no account". */
const emptyAccountToNull = (value) => (value && !value.email && !value.password ? null : value);

const createTrainerSchema = z.object({
  ...baseFields,
  greenlite: newAccount,
  hirepower: z.preprocess(emptyAccountToNull, newAccount.nullable().optional()),
});

const updateTrainerSchema = z.object({
  ...baseFields,
  greenlite: existingAccount,
  hirepower: z.preprocess(emptyAccountToNull, existingAccount.nullable().optional()),
});

const updateTrainerCheckInSchema = z.object({
  checkInNumber: z.number().int().min(1).max(100).nullable(),
  checkInStatus: z.enum(['done', 'pending']),
  checkInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
});

const trainerSelfUpdateSchema = z.object({
  linkedinId: optionalText(255).optional(),
  greenlite: z.object({
    password: z.string().max(200).optional().default(''),
  }).optional(),
  hirepower: z.object({
    password: z.string().max(200).optional().default(''),
  }).optional(),
});

module.exports = {
  createTrainerSchema,
  updateTrainerSchema,
  trainerSelfUpdateSchema,
  updateTrainerCheckInSchema,
};
