const { z } = require('zod');
const { CURRENCIES, PLATFORMS, PROJECT_STATUSES } = require('../../utils/constants');
const { amount, count, optionalDate, optionalText } = require('../../utils/validators');

/**
 * Running totals for a project. amountReceived is the total paid amount in
 * amountCurrency; the server stores it in both INR and USD.
 */
const progressFields = {
  tasksCompleted: count('Tasks completed').default(0),
  tasksPaid: count('Paid tasks').default(0),
  amountReceived: amount('Total paid amount').default(0),
  amountCurrency: z.enum(CURRENCIES).default('INR'),
};

function checkPaidTasks(project, ctx) {
  if (project.tasksPaid > project.tasksCompleted) {
    ctx.addIssue({
      code: 'custom',
      path: ['tasksPaid'],
      message: 'Paid tasks cannot be more than completed tasks',
    });
  }
}

/** Admin: full create / edit. */
const projectSchema = z
  .object({
    projectName: z.string().trim().min(1, 'Project name is required').max(150),
    platform: z.preprocess((value) => value || null, z.enum(PLATFORMS).nullable()),
    status: z.enum(PROJECT_STATUSES).default('active'),
    startedOn: optionalDate('Start date'),
    notes: optionalText(255),
    ...progressFields,
  })
  .superRefine(checkPaidTasks);

/** Admin or trainer: only the numbers (tasks and amount). */
const progressSchema = z.object(progressFields).superRefine(checkPaidTasks);

module.exports = { projectSchema, progressSchema };
