const { z } = require('zod');

const whatsappTemplateSchema = z.object({
  name: z.string().trim().min(1, 'Template name is required').max(150),
  description: z.string().trim().min(1, 'Description is required').max(5000),
});

module.exports = { whatsappTemplateSchema };
