const { z } = require('zod');
const { date } = require('../../utils/validators');

const noteSchema = z.object({
  content: z.string().trim().min(1, 'Note is required').max(5000),
  noteDate: date('Note date'),
  status: z.enum(['pending', 'done']).default('pending'),
});

module.exports = { noteSchema };
