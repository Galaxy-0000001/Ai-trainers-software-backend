ALTER TABLE hospital_leads
  ADD COLUMN hospital_id VARCHAR(50) NULL AFTER id,
  ADD COLUMN hospital_type VARCHAR(50) NULL AFTER hospital_name,
  ADD COLUMN email VARCHAR(150) NULL AFTER doctor_name,
  ADD COLUMN pincode VARCHAR(20) NULL AFTER email,
  ADD COLUMN address VARCHAR(500) NULL AFTER pincode;

INSERT INTO hospital_leads (
  hospital_id, hospital_name, hospital_type, phone, doctor_name, email, pincode, address
)
SELECT
  'HOSP99G91222',
  'Divisional Railway Hospital',
  'GOI',
  '9794842505',
  NULL,
  'drcharucs@gmail.com',
  '226006',
  'Badshah Nagar, Lucknow, Up'
FROM DUAL
WHERE NOT EXISTS (
  SELECT 1 FROM hospital_leads WHERE hospital_id = 'HOSP99G91222'
);
