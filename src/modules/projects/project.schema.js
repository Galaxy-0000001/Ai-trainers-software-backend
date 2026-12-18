const { z } = require('zod');
const { PLATFORMS, PROJECT_STATUSES } = require('../../utils/constants');
const { amount, count, optionalDate, optionalText } = require('../../utils/validators');

const progressFields = {
  tasksCompleted: count('Tasks completed').default(0),
  tasksPaid: count('Paid tasks').default(0),
  amountReceived: amount('Amount received').default(0),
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
const progressSchema = z.object(progressFields);

module.exports = { projectSchema, progressSchema };
