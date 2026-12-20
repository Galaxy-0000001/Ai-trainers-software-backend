const { z } = require('zod');
const { PLATFORMS, PROJECT_STATUSES } = require('../../utils/constants');
const { amount, count, optionalDate, optionalText } = require('../../utils/validators');

const zeroIfEmpty = (schema) => z.preprocess((value) => (value === '' || value === null ? undefined : value), schema.default(0));

/**
 * One week's numbers. The amount paid THIS week is typed in both USD and INR
 * (the form fills INR from USD × dollar price, like the payment form).
 */
const weekFields = {
  tasksCompleted: zeroIfEmpty(count('Tasks completed')),
  tasksPaid: zeroIfEmpty(count('Paid tasks')),
  amountUsd: zeroIfEmpty(amount('Amount in USD')),
  amountInr: zeroIfEmpty(amount('Amount in INR')),
};

const projectFields = {
  projectName: z.string().trim().min(1, 'Project name is required').max(150),
  platform: z.preprocess((value) => value || null, z.enum(PLATFORMS).nullable()),
  status: z.enum(PROJECT_STATUSES).default('active'),
  startedOn: optionalDate('Start date'),
  notes: optionalText(255),
};

/** New project, optionally with its 1st week's numbers. */
const projectSchema = z.object({ ...projectFields, ...weekFields });

/** Admin: edit a project's details. Numbers are changed through its weeks. */
const projectDetailsSchema = z.object(projectFields);

/** Add or edit one week entry. */
const weekSchema = z.object(weekFields);

module.exports = { projectSchema, projectDetailsSchema, weekSchema };
