ALTER TABLE hospital_leads
  MODIFY COLUMN status ENUM(
    'new',
    'message',
    'meeting',
    'ready_for_project',
    'deal_sign',
    'deal_close',
    'not_deal',
    'hold'
  ) NOT NULL DEFAULT 'new';

UPDATE hospital_leads
SET status = 'new'
WHERE hospital_id = 'HOSP99G91222' AND status = 'message';
