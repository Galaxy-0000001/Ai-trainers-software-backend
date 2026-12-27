INSERT INTO whatsapp_templates (admin_id, name, description)
SELECT
  admins.id,
  'Payment received',
  'Hi {{name}}, your payment of {{amount}} was received in our bank on {{date}}. Week date: {{week}}. Payment details: {{amount}} received. Thank you.'
FROM admins
WHERE NOT EXISTS (
  SELECT 1
  FROM whatsapp_templates
  WHERE whatsapp_templates.admin_id = admins.id
    AND whatsapp_templates.name = 'Payment received'
);
